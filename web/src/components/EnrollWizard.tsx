"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { ageGroups, brand } from "@/lib/brand";
import { money, quote, SIBLING_RATE } from "@/lib/pricing";
import { ApiError, remote, submitToGateway } from "@/lib/remote";
import { api, REMOTE, useDB } from "@/lib/store";
import type { AgeGroup, Enrollment } from "@/lib/types";
import { useUnsavedWarning } from "@/lib/useUnsavedWarning";
import { seatsLeft } from "./HomeSections";

type Step = "age" | "course" | "parent" | "confirm" | "paying" | "done";

const STEPS: { id: Step; label: string }[] = [
  { id: "age", label: "孩子" },
  { id: "course", label: "課程" },
  { id: "parent", label: "聯絡資料" },
  { id: "confirm", label: "確認付款" },
];

const AGES = [4, 5, 6, 7, 8, 9, 10, 11, 12];

const groupOf = (age: number): AgeGroup => (age <= ageGroups.toddler.max ? "toddler" : "kids");

const PHONE = /^09\d{2}-?\d{3}-?\d{3}$/;

export function EnrollWizard() {
  const { courses, teachers } = useDB();
  // 從課程卡「報名這堂」進來時，預先選好課程
  const presetId = useSearchParams().get("course");
  const preset = courses.find((c) => c.id === presetId);
  const [step, setStep] = useState<Step>("age");
  const [childAge, setChildAge] = useState<number | null>(null);
  const [childName, setChildName] = useState("");
  const [courseId, setCourseId] = useState<string | null>(preset?.id ?? null);
  const [planId, setPlanId] = useState<string | null>(preset?.plans[0]?.id ?? null);
  const [addOnIds, setAddOnIds] = useState<string[]>([]);
  const [sibling, setSibling] = useState(false);
  const [parentName, setParentName] = useState("");
  const [phone, setPhone] = useState("");
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // 填到一半要離開時提醒；付款中和完成後就不擋
  useUnsavedWarning(step === "course" || step === "parent" || step === "confirm");
  const formRef = useRef<HTMLDivElement>(null);


  const course = courses.find((c) => c.id === courseId) ?? null;
  const group = childAge ? groupOf(childAge) : null;
  const options = useMemo(
    () => courses.filter((c) => c.published && c.ageGroup === group),
    [courses, group],
  );
  const q = course && planId ? quote(course, planId, addOnIds, sibling) : null;

  function go(next: Step) {
    setErrors({});
    setStep(next);
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0 });
      headingRef.current?.focus({ preventScroll: true });
    });
  }

  function fail(errs: Record<string, string>) {
    setErrors(errs);
    requestAnimationFrame(() => {
      const first = formRef.current?.querySelector<HTMLElement>("[aria-invalid='true'], [data-invalid='true']");
      first?.focus();
    });
  }

  function nextFromAge() {
    const errs: Record<string, string> = {};
    if (!childAge) errs.age = "請選孩子的年紀";
    if (!childName.trim()) errs.childName = "請填孩子的名字或暱稱";
    if (Object.keys(errs).length) return fail(errs);
    if (course && course.ageGroup !== groupOf(childAge!)) {
      setCourseId(null);
      setPlanId(null);
      setAddOnIds([]);
    }
    go("course");
  }

  function nextFromCourse() {
    if (!course) return fail({ course: "請選一堂課" });
    if (!planId) return fail({ plan: "請選一個方案" });
    go("parent");
  }

  function nextFromParent() {
    const errs: Record<string, string> = {};
    if (!parentName.trim()) errs.parentName = "請填家長姓名";
    if (!PHONE.test(phone.trim())) errs.phone = "請填 09 開頭的 10 碼手機號碼，例如 0912-345-678";
    if (Object.keys(errs).length) return fail(errs);
    go("confirm");
  }

  const [busy, setBusy] = useState(false);

  /** 後端模式：建立報名 → 拿綠界表單 → 跳到綠界付款頁。 */
  async function payRemote() {
    setBusy(true);
    try {
      const created = await remote.createEnrollment({
        parentName: parentName.trim(),
        phone: phone.trim(),
        childName: childName.trim(),
        childAge: childAge!,
        courseId: course!.id,
        planId: planId!,
        addOnIds,
        siblingDiscount: sibling,
      });
      const co = await remote.checkout(created.token);
      submitToGateway(co.action, co.fields);
    } catch (e) {
      setBusy(false);
      fail({ agree: e instanceof ApiError ? e.message : "連線失敗，請稍後再試" });
    }
  }

  function pay() {
    if (!agree) return fail({ agree: "請先勾選同意退費規則" });
    if (REMOTE) return void payRemote();
    const e = api.createEnrollment({
      parentName: parentName.trim(),
      phone: phone.trim(),
      childName: childName.trim(),
      childAge: childAge!,
      courseId: course!.id,
      planId: planId!,
      addOnIds,
      siblingDiscount: sibling,
    });
    setEnrollment(e);
    go("paying");
  }

  function finishPayment(ok: boolean) {
    if (!enrollment) return;
    if (ok) {
      api.setStatus(enrollment.id, "paid");
      go("done");
    } else {
      go("confirm");
      setErrors({ agree: "付款沒有完成，名額先幫你保留 30 分鐘，可以再試一次。" });
    }
  }

  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const plan = course?.plans.find((p) => p.id === planId);
  const teacher = teachers.find((t) => t.id === course?.teacherId);

  return (
    <div className="wizard" ref={formRef}>
      {stepIndex >= 0 && (
        <ol className="progress" aria-label="報名進度">
          {STEPS.map((s, i) => (
            <li key={s.id} data-state={i < stepIndex ? "done" : i === stepIndex ? "current" : "todo"} aria-current={i === stepIndex ? "step" : undefined}>
              <span className="dot num">{i + 1}</span>
              {s.label}
            </li>
          ))}
        </ol>
      )}

      {step === "age" && (
        <div className="panel card">
          <h2 ref={headingRef} tabIndex={-1}>
            孩子今年幾歲？
          </h2>
          <p className="muted">我們會只列出這個年紀能上的班。</p>
          <fieldset className="field">
            <legend className="label">年紀</legend>
            <div className="age-grid" role="group" aria-label="年紀" data-invalid={!!errors.age} aria-describedby={errors.age ? "age-err" : undefined} tabIndex={errors.age ? -1 : undefined}>
              {AGES.map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={childAge === a}
                  className="chip age-chip num"
                  onClick={() => setChildAge(a)}
                >
                  {a} 歲
                </button>
              ))}
            </div>
            {group && <p className="hint">會上「{ageGroups[group].label}（{ageGroups[group].range}）」</p>}
            {errors.age && <p id="age-err" className="error">{errors.age}</p>}
          </fieldset>
          <div className="field">
            <label htmlFor="childName">孩子的名字或暱稱</label>
            <input
              id="childName"
              name="childName"
              className="input"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              autoComplete="off"
              maxLength={20}
              aria-invalid={!!errors.childName}
              aria-describedby={errors.childName ? "childName-err" : undefined}
            />
            {errors.childName && <p id="childName-err" className="error">{errors.childName}</p>}
          </div>
          <div className="panel-actions">
            <Link href="/" className="btn btn-ghost">
              回首頁
            </Link>
            <button type="button" className="btn btn-primary" onClick={nextFromAge}>
              下一步：選課程
            </button>
          </div>
        </div>
      )}

      {step === "course" && group && (
        <div className="panel card">
          <h2 ref={headingRef} tabIndex={-1}>
            選課程和方案
          </h2>
          <fieldset className="field">
            <legend className="label">{ageGroups[group].label}的課</legend>
            <div className="option-list" aria-invalid={!!errors.course} tabIndex={errors.course ? -1 : undefined}>
              {options.map((c) => {
                const left = seatsLeft(c);
                return (
                  <label key={c.id} className="option" data-disabled={left === 0}>
                    <input
                      type="radio"
                      name="course"
                      checked={courseId === c.id}
                      disabled={left === 0}
                      onChange={() => {
                        setCourseId(c.id);
                        setPlanId(c.plans[0]?.id ?? null);
                        setAddOnIds([]);
                      }}
                    />
                    <span>
                      <strong>{c.name}</strong>
                      <span className="small muted">
                        {c.schedule} · {left === 0 ? "這期額滿" : `剩 ${left} 位`}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
            {errors.course && <p className="error">{errors.course}</p>}
          </fieldset>

          {course && (
            <>
              <fieldset className="field">
                <legend className="label">方案</legend>
                <div className="option-grid" aria-invalid={!!errors.plan} tabIndex={errors.plan ? -1 : undefined}>
                  {course.plans.map((p) => (
                    <label key={p.id} className="option option-tile">
                      <input type="radio" name="plan" checked={planId === p.id} onChange={() => setPlanId(p.id)} />
                      <span>
                        <strong>{p.name}</strong>
                        <span className="num">{money(p.price)}</span>
                        {p.price !== null && p.lessons > 1 && (
                          <span className="small muted num">每堂約 {money(Math.round(p.price / p.lessons))}</span>
                        )}
                      </span>
                    </label>
                  ))}
                </div>
                {errors.plan && <p className="error">{errors.plan}</p>}
              </fieldset>

              <fieldset className="field">
                <legend className="label">加購和優惠</legend>
                <div className="option-list">
                  {course.addOns.map((a) => (
                    <label key={a.id} className="option">
                      <input
                        type="checkbox"
                        checked={addOnIds.includes(a.id)}
                        onChange={(e) =>
                          setAddOnIds((ids) => (e.target.checked ? [...ids, a.id] : ids.filter((x) => x !== a.id)))
                        }
                      />
                      <span>
                        <strong>{a.name}</strong>
                        <span className="small muted num">+ {money(a.price)}，紙筆顏料都準備好，不用自己買</span>
                      </span>
                    </label>
                  ))}
                  <label className="option">
                    <input type="checkbox" checked={sibling} onChange={(e) => setSibling(e.target.checked)} />
                    <span>
                      <strong>兄弟姊妹一起報名</strong>
                      <span className="small muted">學費打 {SIBLING_RATE * 10} 折（材料包不打折），另一位請再填一次報名</span>
                    </span>
                  </label>
                </div>
              </fieldset>
            </>
          )}

          <div className="panel-actions">
            <button type="button" className="btn btn-ghost" onClick={() => go("age")}>
              上一步
            </button>
            <button type="button" className="btn btn-primary" onClick={nextFromCourse}>
              下一步：聯絡資料
            </button>
          </div>
        </div>
      )}

      {step === "parent" && (
        <div className="panel card">
          <h2 ref={headingRef} tabIndex={-1}>
            家長聯絡資料
          </h2>
          <p className="muted">只用來聯絡上課的事，不會拿去做別的用途。</p>
          <div className="field">
            <label htmlFor="parentName">家長姓名</label>
            <input
              id="parentName"
              name="parentName"
              className="input"
              value={parentName}
              onChange={(e) => setParentName(e.target.value)}
              autoComplete="name"
              maxLength={30}
              aria-invalid={!!errors.parentName}
              aria-describedby={errors.parentName ? "parentName-err" : undefined}
            />
            {errors.parentName && <p id="parentName-err" className="error">{errors.parentName}</p>}
          </div>
          <div className="field">
            <label htmlFor="phone">手機號碼</label>
            <input
              id="phone"
              name="phone"
              className="input num"
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
              placeholder="例如 0912-345-678…"
              maxLength={12}
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? "phone-err" : "phone-hint"}
            />
            {errors.phone ? (
              <p id="phone-err" className="error">{errors.phone}</p>
            ) : (
              <p id="phone-hint" className="hint">付款完成後，會請你加教室的 LINE 官方帳號，之後的通知都傳到 LINE。</p>
            )}
          </div>
          <div className="panel-actions">
            <button type="button" className="btn btn-ghost" onClick={() => go("course")}>
              上一步
            </button>
            <button type="button" className="btn btn-primary" onClick={nextFromParent}>
              下一步：確認
            </button>
          </div>
        </div>
      )}

      {step === "confirm" && course && plan && q && (
        <div className="panel card">
          <h2 ref={headingRef} tabIndex={-1}>
            確認報名內容
          </h2>
          <dl className="summary">
            <div>
              <dt>孩子</dt>
              <dd>
                {childName}（{childAge} 歲）
              </dd>
            </div>
            <div>
              <dt>課程</dt>
              <dd>
                {course.name} · {course.schedule}
                {teacher && ` · ${teacher.name}`}
              </dd>
            </div>
            <div>
              <dt>家長</dt>
              <dd>
                {parentName} · <span className="num">{phone}</span>
              </dd>
            </div>
          </dl>
          <Receipt planName={plan.name} q={q} addOns={course.addOns.filter((a) => addOnIds.includes(a.id))} sibling={sibling} />
          <label className="option agree">
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => setAgree(e.target.checked)}
              aria-invalid={!!errors.agree}
              aria-describedby={errors.agree ? "agree-err" : undefined}
            />
            <span>我已了解退費規則：開課前 7 天可全額退費，開課後依未上堂數退費（示範條款）。</span>
          </label>
          {errors.agree && <p id="agree-err" className="error">{errors.agree}</p>}
          <div className="panel-actions">
            <button type="button" className="btn btn-ghost" onClick={() => go("parent")}>
              上一步
            </button>
            <button type="button" className="btn btn-primary" onClick={pay} disabled={busy}>
              {busy ? "前往付款頁…" : <>前往付款 <span className="num">{money(q.total)}</span></>}
            </button>
          </div>
        </div>
      )}

      {step === "paying" && enrollment && (
        <div className="panel card gateway">
          <p className="gateway-badge small">模擬付款頁 · 正式上線會跳到綠界付款頁</p>
          <h2 ref={headingRef} tabIndex={-1}>
            付款
          </h2>
          <p>
            訂單編號 <span className="num">{enrollment.id}</span>
          </p>
          <p className="gateway-amount num">{money(enrollment.total)}</p>
          <p className="muted small">這裡是示範，不會真的扣款。你可以試試兩種結果：</p>
          <div className="panel-actions">
            <button type="button" className="btn" onClick={() => finishPayment(false)}>
              付款失敗
            </button>
            <button type="button" className="btn btn-primary" onClick={() => finishPayment(true)}>
              付款成功
            </button>
          </div>
        </div>
      )}

      {step === "done" && enrollment && course && (
        <div className="panel card done">
          <h2 ref={headingRef} tabIndex={-1}>
            報名完成，謝謝你！
          </h2>
          <p>
            {childName}的「{course.name}」已經保留好位子。家長的 LINE 會收到這則通知：
          </p>
          <LineBubble
            text={`【${brand.shortName}】報名成功\n${childName}・${course.name}\n${course.schedule}\n已收到款項 ${money(enrollment.total)}\n開課前一天會再提醒你，有問題直接回覆這則訊息喔！`}
          />
          <p className="small muted">示範說明：正式版由後端用 LINE Messaging API 推播，家長加入教室官方帳號後就能收到。</p>
          <div className="panel-actions">
            <Link href="/" className="btn">
              回首頁
            </Link>
            <Link href="/admin" className="btn btn-primary">
              換成老闆看看後台
            </Link>
          </div>
        </div>
      )}

      {q && (step === "course" || step === "parent") && (
        <div className="total-bar" aria-live="polite">
          <span className="small muted">目前總額（示範價）</span>
          <strong className="num">{money(q.total)}</strong>
        </div>
      )}
    </div>
  );
}

function Receipt({
  planName,
  q,
  addOns,
  sibling,
}: {
  planName: string;
  q: ReturnType<typeof quote>;
  addOns: { id: string; name: string; price: number | null }[];
  sibling: boolean;
}) {
  return (
    <table className="receipt num">
      <caption className="sr-only">費用明細</caption>
      <tbody>
        <tr>
          <th scope="row">{planName}</th>
          <td>{money(q.tuition)}</td>
        </tr>
        {sibling && (
          <tr>
            <th scope="row">兄弟姊妹 {SIBLING_RATE * 10} 折</th>
            <td>− {money(q.discount)}</td>
          </tr>
        )}
        {addOns.map((a) => (
          <tr key={a.id}>
            <th scope="row">{a.name}</th>
            <td>{money(a.price)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">合計</th>
          <td>{money(q.total)}</td>
        </tr>
      </tfoot>
    </table>
  );
}

export function LineBubble({ text }: { text: string }) {
  return (
    <div className="line-mock" aria-label="LINE 訊息預覽">
      <div className="line-head">
        <span className="line-avatar" aria-hidden="true" />
        <span className="small">{brand.shortName}（LINE 官方帳號）</span>
      </div>
      <p className="line-bubble">{text}</p>
    </div>
  );
}
