import { COURSES } from "../data/coursesData";

function readCheckedTopics(course) {
  const key = `studyflix_syllabus_${course.id}`;
  const raw = localStorage.getItem(key);
  if (!raw) return {};

  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new TypeError(`Invalid syllabus progress for ${course.id}`);
  }
  return parsed;
}

export function getLearningProgressSnapshot(courses = COURSES) {
  const courseProgress = (Array.isArray(courses) ? courses : []).map((course) => {
    const topics = (course.modules || []).flatMap((module) =>
      (module.topics || []).map((topic) => `${module.id}-${topic}`)
    );
    let completed = 0;
    let hasDataError = false;

    try {
      const checkedTopics = readCheckedTopics(course);
      completed = topics.filter((topicKey) => checkedTopics[topicKey] === true).length;
    } catch (error) {
      hasDataError = true;
      console.error(`Unable to read syllabus progress for ${course.id}:`, error);
    }

    const total = topics.length;
    return {
      id: course.id,
      title: course.title,
      category: course.category,
      tagline: course.tagline,
      icon: course.icon,
      completed,
      total,
      percent: total > 0 ? Math.round((completed / total) * 100) : 0,
      isComplete: total > 0 && completed === total,
      hasDataError
    };
  });

  const completedTopics = courseProgress.reduce(
    (total, course) => total + course.completed,
    0
  );
  const totalTopics = courseProgress.reduce(
    (total, course) => total + course.total,
    0
  );

  return {
    courses: courseProgress,
    completedTopics,
    totalTopics,
    overallPercent:
      totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0,
    hasCourses: courseProgress.length > 0,
    hasDataError: courseProgress.some((course) => course.hasDataError),
    allComplete: totalTopics > 0 && completedTopics === totalTopics
  };
}

export function getContinueCourse(courseProgress, lastActiveCourseId) {
  if (!courseProgress.length) return null;

  const lastActiveCourse = courseProgress.find(
    (course) => course.id === lastActiveCourseId
  );
  if (lastActiveCourse && !lastActiveCourse.isComplete) return lastActiveCourse;

  return (
    courseProgress.find((course) => course.total > 0 && !course.isComplete) ||
    courseProgress[0]
  );
}
