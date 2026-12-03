"use server";

import { redirect } from "next/navigation";
import { getUser, isEnrolled } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe";
import { grantEnrollment } from "@/lib/enroll";
import { SITE_URL } from "@/lib/site";
import type { Course } from "@/lib/types";

import { isBook } from "@/lib/books";
import { HANDBOOK } from "@/lib/linux-lab/product";

function integrationId() {
  const letters = Array.from({ length: 8 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join("");
  return `rankcore-academy-course-${letters}`;
}

export async function enrollAction(formData: FormData) {
  const courseId = String(formData.get("course_id") ?? "");
  const supabase = await createClient();
  const { data } = await supabase
    .from("courses")
    .select("id, slug, title, subtitle, price_cents, currency, cover_image_url")
    .eq("id", courseId)
    .eq("status", "published")
    .maybeSingle();
  const course = data as Pick<Course, "id" | "slug" | "title" | "subtitle" | "price_cents" | "currency" | "cover_image_url"> | null;
  if (!course) redirect("/courses");

  const user = await getUser();
  const book = isBook(course.slug);
  if (!user && (!book || !course.price_cents)) redirect(`/signup?next=${encodeURIComponent(`/courses/${course.slug}`)}`);

  if (user && await isEnrolled(user.id, course.id)) redirect(`/learn/${course.slug}`);

  if (user && course.price_cents === 0) {
    await grantEnrollment(user.id, course.id, "free");
    redirect(`/learn/${course.slug}`);
  }

  const metadata: Record<string,string> = {course_id:course.id};
  if (user) metadata.user_id = user.id;
  else metadata.guest_book = "1";
  if (course.slug === "linux-commands") metadata.book_edition = HANDBOOK.kind;
  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer_email: user?.email,
    client_reference_id: user?.id,
    automatic_tax: book ? { enabled:true } : undefined,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: course.currency,
          unit_amount: course.price_cents,
          tax_behavior: book ? "exclusive" : undefined,
          product_data: {
            name: course.title,
            tax_code: book ? "txcd_10302000" : undefined,
            description: course.subtitle ?? undefined,
            images: course.cover_image_url ? [course.cover_image_url] : undefined,
            metadata: { course_id: course.id },
          },
        },
      },
    ],
    metadata,
    payment_intent_data: { metadata },
    integration_identifier: integrationId(),
    success_url: `${SITE_URL}/checkout/success?${user ? "" : "guest=1&"}session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${SITE_URL}/courses/${course.slug}?canceled=1`,
  });

  redirect(session.url!);
}
