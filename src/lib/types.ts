export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  is_admin: boolean;
};

export type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  video_uid: string | null;
  tags: string[];
  attachments: import("./embeds").Attachment[];
  status: "draft" | "published";
  published_at: string | null;
  /** Profile that created the post. Public readers cannot load that profile's name. */
  author_id: string | null;
  created_at: string;
  updated_at: string;
};

export type Course = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string;
  cover_image_url: string | null;
  trailer_video_uid: string | null;
  price_cents: number;
  currency: string;
  status: "draft" | "published";
  created_at: string;
};

export type Lesson = {
  id: string;
  course_id: string;
  title: string;
  description: string;
  video_uid: string | null;
  duration_seconds: number | null;
  position: number;
  is_preview: boolean;
  attachments?: import("./embeds").Attachment[];
};

export type Enrollment = {
  id: string;
  user_id: string;
  course_id: string;
  source: "stripe" | "free" | "admin";
  created_at: string;
};
