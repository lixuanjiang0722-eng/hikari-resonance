import type { AcademicPlan, PlannedCourse } from "../../data/gameSaves";

const weekdays = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

function CourseDetails({ course }: { course: PlannedCourse }) {
  return <>{course.start}–{course.end} · {course.title} · {course.locationName ?? "地点待确认"}</>;
}

export function GameAcademicPlan({ plan }: { plan: AcademicPlan }) {
  const next = plan.courses.find(course => course.id === plan.next?.courseId);
  return (
    <section className="game-academic-plan" aria-label="学业计划">
      <h3>学业计划</h3>
      <p>拟定教学期 {plan.termStart} 至 {plan.termEnd}。正式安排以报到及选课通知为准。</p>
      {plan.unreadableCount > 0 && <p role="status">有 {plan.unreadableCount} 条拟定课程无法显示。</p>}
      {plan.courses.length === 0 ? <p>存档里还没有可用的课程计划。</p> :
        plan.next && next ? <p>
          <strong>下一节拟定课程</strong> · {plan.next.date} <CourseDetails course={next} />
        </p> : <p>{plan.today > plan.termEnd ? "本学期拟定教学期已结束。" : "本学期没有后续拟定课程。"}</p>}
      {plan.courses.length > 0 && <details>
        <summary>查看每周拟定课表</summary>
        <ul>
          {plan.courses.map(course => <li key={course.id}>
            {weekdays[course.day - 1]} · <CourseDetails course={course} />
          </li>)}
        </ul>
      </details>}
    </section>
  );
}
