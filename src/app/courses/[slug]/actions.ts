"use server";

import { redirect } from "next/navigation";
import { getUser, isEnrolled } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe";
import { grantEnrollment } from "@/lib/enroll";
import { pythonCourse, pythonPortalHref } from "@/lib/python-course/product";
import { SITE_URL } from "@/lib/site";
import type { Course } from "@/lib/types";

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
  if (!course || (course.slug === pythonCourse.slug && course.price_cents <= 0)) redirect("/courses");

  const user = await getUser();
  if (!user || (course.slug === pythonCourse.slug && !user.email_confirmed_at)) redirect(`/signup?next=${encodeURIComponent(`/courses/${course.slug}`)}`);

  if (await isEnrolled(user.id, course.id)) redirect(course.slug === pythonCourse.slug ? pythonPortalHref() : `/learn/${course.slug}`);

  if (course.price_cents === 0) {
    await grantEnrollment(user.id, course.id, "free");
    redirect(`/learn/${course.slug}`);
  }

  const session = await getStripe().checkout.sessions.create({
    mode: "payment",
    customer_email: user.email,
    client_reference_id: user.id,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: course.currency,
          unit_amount: course.price_cents,
          product_data: {
            name: course.title,
            description: course.subtitle ?? undefined,
            images: course.cover_image_url ? [course.cover_image_url] : undefined,
            metadata: { course_id: course.id },
          },
        },
      },
    ],
    metadata: { user_id: user.id, course_id: course.id, course_slug: course.slug },
    payment_intent_data: { metadata: { user_id: user.id, course_id: course.id } },
    integration_identifier: integrationId(),
    success_url: `${SITE_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${SITE_URL}/courses/${course.slug}?canceled=1`,
  });

  redirect(session.url!);
}
