// 저장된 화면 위치와 별개로, 명시적으로 관리자 화면을 요청하는 주소만 판별합니다.
export function adminRoute(url) {
  return url.searchParams.get("admin") === "1" || url.searchParams.get("mode") === "detail" ||
    /^#(?:admin|detail)\b/i.test(url.hash);
}

export function adminAction(action) {
  return /^(?:admin(?:-|$)|inq-|mode-detail$|scroll-calc$|amt-reset$|download$|print-quote$|save-png$|copy-quote$|sheet-back$)/.test(action);
}

export const styleGuides = [
  ["회벽화이트", "화이트 오크", "밝은 톤을 이어 공간을 넓게 보이게 합니다.",
    "무광 화이트 수납장", "벽과 같은 색의 걸레받이", "그림자가 부드러운 간접조명"],
  ["화이트", "내추럴 오크", "나뭇결을 살려 편안한 분위기를 만듭니다.",
    "오크 무늬 하부장", "아이보리 패브릭", "따뜻한 색온도의 펜던트 조명"],
  ["포그그레이", "베이지 오크", "톤을 낮춘 베이지로 호텔처럼 차분하게 꾸밉니다.",
    "침대 헤드 간접조명", "샌드 베이지 타일", "브러시드 골드 손잡이"],
  ["그레이지", "그레이 오크", "명도 차이로 선명한 윤곽을 만듭니다.",
    "차콜 포인트 가구", "무광 스톤 상판", "블랙 수전과 문손잡이"],
  ["밀크화이트", "애쉬", "밝은 나무와 부드러운 색으로 자연광을 살립니다.",
    "애쉬 원목 선반", "파스텔 포인트 도어", "작은 무광 모자이크 타일"],
  ["실크 토프", "월넛", "짙은 나무와 석재의 질감을 대비시킵니다.",
    "월넛 무늬 벽면", "큰 판형의 포세린 타일", "밝기 조절이 가능한 매립등"],
].map(([wall, floor, concept, ...points]) => ({ wall, floor, concept, points }));

export const roomNames = ["거실", "주방 / 식당", "안방", "욕실"];
const roomKeys = ["", "kitchen", "bedroom", "bath"];
export function stylePhotos(style) {
  return roomNames.map((room, i) => ({
    room,
    src: i === 0 ? `./${style}.webp` : style === 0 ? `./r${i}.webp` : `./s${style}-${roomKeys[i]}.webp`,
  }));
}
