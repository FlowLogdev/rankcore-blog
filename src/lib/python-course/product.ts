import syllabusData from "./syllabus.json";

export const pythonCourse = {
  title: "Python from First Line to Portfolio",
  slug: "python-from-first-line-to-portfolio",
  origin: "https://python.rankcore.ai",
  path: "/python-course",
  cover: "/python-portfolio-cover.jpg",
} as const;

export const pythonCourseSalesPath = `/courses/${pythonCourse.slug}`;
export const pythonSyllabus = syllabusData;
export const pythonCourseGroups = [...new Set(pythonSyllabus.map(({ group }) => group))];
export const pythonPortalHref = () =>
  process.env.PYTHON_COURSE_PORTAL_LIVE === "1" ? pythonCourse.origin : pythonCourse.path;
