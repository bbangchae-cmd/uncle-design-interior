export const styles = [
  "모던 화이트",
  "내추럴 우드",
  "호텔식 베이지",
  "모던 그레이",
  "북유럽 감성",
  "프리미엄 럭셔리",
];
export const extras = [
  "확장공사",
  "주방 고급형",
  "욕실 고급형",
  "조명 고급형",
  "시스템에어컨",
  "실링팬",
  "중문",
];
export const amounts = [550, 350, 280, 150, 450, 80, 160];
export function quote({ area, selected }) {
  const lines = [["전체 리모델링 (기본)", area * 2000000]];
  extras.forEach((label, i) => {
    if (selected.includes(i)) lines.push([label, amounts[i] * 10000]);
  });
  return { lines, total: lines.reduce((sum, row) => sum + row[1], 0) };
}
