// 오늘은 사용자 현지 날짜로 정하고, 일수 계산은 DST 영향을 받지 않도록 UTC로 합니다.
const pad = (n) => String(n).padStart(2, "0");
export function localDay(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function validDate(value) {
  if (typeof value !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return "";
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value) ? value : "";
}

export function calendarMonth(month, offset = 0) {
  const first = new Date(month + "-01");
  first.setUTCMonth(first.getUTCMonth() + offset);
  const key = first.toISOString().slice(0, 7);
  const start = first.getUTCDay();
  const last = new Date(first);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  return {
    key,
    title: `${first.getUTCFullYear()}년 ${first.getUTCMonth() + 1}월`,
    start,
    dates: Array.from({ length: last.getUTCDate() }, (_, i) => key + "-" + pad(i + 1)),
  };
}

export function dateLabel(value) {
  const [year, month, day] = value.split("-").map(Number);
  const part = day <= 10 ? "초순" : day <= 20 ? "중순" : "하순";
  return `${year}년 ${month}월 ${part} (${month}/${day} 시작)`;
}

export function completion(value, duration) {
  const end = new Date(value);
  end.setUTCDate(end.getUTCDate() + duration.days);
  return `${end.getUTCMonth() + 1}월 ${end.getUTCDate()}일경 완공 예상 (약 ${duration.short})`;
}
