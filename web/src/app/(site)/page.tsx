import Link from "next/link";
import { HeroArt, Underline } from "@/components/Doodles";
import { Announcement, CourseList, TeacherList, VisitInfo } from "@/components/HomeSections";
import { brand } from "@/lib/brand";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <h1>
              {brand.name}
              <Underline />
            </h1>
            <p className="hero-lead">{brand.tagline}</p>
            <ul className="hero-facts">
              <li>4～12 歲，分幼兒班、兒童班</li>
              <li>小班制，一班最多 10 位</li>
              <li>線上報名繳費，LINE 收通知</li>
            </ul>
            <div className="hero-actions">
              <Link href="/enroll" className="btn btn-primary">
                我要報名
              </Link>
              <a href="#courses" className="btn">
                先看看課程
              </a>
            </div>
          </div>
          <HeroArt />
        </div>
      </section>

      <Announcement />

      <section id="courses" className="section">
        <div className="wrap">
          <div className="section-head">
            <h2>
              這一期的課
              <Underline />
            </h2>
            <p>先選孩子的年紀，就只會看到他能上的班。名額會隨報名即時更新。</p>
          </div>
          <CourseList />
        </div>
      </section>

      <section id="teachers" className="section section-alt">
        <div className="wrap">
          <div className="section-head">
            <h2>
              陪孩子畫畫的人
              <Underline />
            </h2>
          </div>
          <TeacherList />
        </div>
      </section>

      <section id="how" className="section">
        <div className="wrap">
          <div className="section-head">
            <h2>
              報名只要三步
              <Underline />
            </h2>
            <p>不用下載 App，也不用加一堆群組。手機上幾分鐘就能完成。</p>
          </div>
          <ol className="steps">
            <li className="card taped">
              <h3>選年紀和課程</h3>
              <p>挑方案、勾加購，總金額當場算給你看。</p>
            </li>
            <li className="card taped">
              <h3>線上付款</h3>
              <p>信用卡、ATM、超商代碼都可以，付完立刻確認。</p>
            </li>
            <li className="card taped">
              <h3>LINE 收到通知</h3>
              <p>報名成功、上課提醒、繳費到期，都會傳到你的 LINE。</p>
            </li>
          </ol>
        </div>
      </section>

      <section id="visit" className="section section-alt">
        <div className="wrap">
          <div className="section-head">
            <h2>
              來教室找我們
              <Underline />
            </h2>
          </div>
          <VisitInfo />
        </div>
      </section>

      <div className="mobile-cta">
        <Link href="/enroll" className="btn btn-primary">
          我要報名
        </Link>
      </div>
    </>
  );
}
