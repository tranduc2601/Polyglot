export function withoutInlineAnswer(prompt) {
  return prompt.replace(/\n\s*(?:[-*]\s*)?\*{0,2}(?:Answer|Đáp án|参考答案|答案|(?:Model\s+)?Candidate\s+Defen[cs]e|Candidate\s+C2\s+Academic\s+Model\s+Defen[cs]e|Candidate\s+Model\s+Answer\s+\d+|Candidate\s+Response\s+\d+|Model\s+(?:Response|Solution|Answer|Essay)|Lời\s+giải\s+mẫu|Benchmark\s+(?:Postdoctoral\s+)?Model\s+Essay|Bài\s+luận\s+mẫu|范文)\*{0,2}\s*[:：]\*{0,2}[\s\S]*$/iu, "").trim();
}

