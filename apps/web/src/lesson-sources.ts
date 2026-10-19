import type { Locale } from "../../../packages/contracts/index.js";

const cefr = {
  vi: "CEFR — Bản bổ sung (2020)",
  en: "CEFR Companion Volume (2020)",
  zh: "欧洲语言共同参考框架补充卷（2020）",
};
const labels: Record<string, Record<Locale, string>> = {
  "https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-companion-volume-and-its-language-versions":
    cefr,
  "https://rm.coe.int/common-european-framework-of-reference-for-languages-learning-teaching/16809ea0d4":
    cefr,
  "https://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202103/t20210329_523304.html":
    {
      vi: "Chuẩn trình độ tiếng Trung GF0025-2021",
      en: "Chinese proficiency standard GF0025-2021",
      zh: "国际中文教育中文水平等级标准 GF0025-2021",
    },
  "https://hsk.cn-bj.ufileos.com/3.0/%E6%96%B0%E7%89%88HSK%E8%80%83%E8%AF%95%E5%A4%A7%E7%BA%B21219.pdf":
    {
      vi: "Đề cương HSK (2025)",
      en: "HSK Syllabus (2025)",
      zh: "HSK考试大纲（2025）",
    },
};

export const lessonSourceTitle = (
  source: { title: string; url: string },
  locale: Locale,
) => labels[source.url]?.[locale] ?? source.title;
