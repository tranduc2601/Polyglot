import type { WritingTier } from "../../../packages/contracts/learning-unit.js";

// Authored targets; reviewed independently of character count or automatic splitting.
export const writingTargets: Record<
  string,
  { tier: WritingTier; targets: string[] }
> = {
  "en-a1-01": { tier: "glyph", targets: ["I", "a", "L"] },
  "en-a1-02": { tier: "glyph", targets: ["S", "h", "e"] },
  "en-a1-03": { tier: "glyph", targets: ["b", "o", "k"] },
  "en-a1-04": { tier: "word", targets: ["Saturday", "Sunday"] },
  "en-a1-05": { tier: "word", targets: ["get up", "walk"] },
  "en-a1-06": { tier: "word", targets: ["partner", "Monday"] },
  "en-a1-07": { tier: "sentence", targets: ["She can draw."] },
  "en-a1-08": { tier: "sentence", targets: ["There is a radio on the shelf."] },
  "en-a1-09": { tier: "sentence", targets: ["How many eggs do we need?"] },
  "en-a1-10": { tier: "sentence", targets: ["She is drawing a picture."] },
  "en-a1-11": { tier: "sentence", targets: ["Turn left at the bank."] },
  "en-a1-12": {
    tier: "sentence",
    targets: ["We meet on Sunday at nine thirty."],
  },
  "en-a2-01": { tier: "word", targets: ["arrive", "collect"] },
  "en-a2-02": { tier: "word", targets: ["prepare", "row"] },
  "en-a2-03": { tier: "word", targets: ["museum", "science"] },
  "en-a2-04": {
    tier: "sentence",
    targets: ["River House is cheaper than Hill Lodge."],
  },
  "en-a2-05": { tier: "sentence", targets: ["I made it last summer."] },
  "en-a2-06": { tier: "sentence", targets: ["She has to return the tools."] },
  "en-a2-07": {
    tier: "sentence",
    targets: ["We have a few bottles of juice."],
  },
  "en-a2-08": { tier: "sentence", targets: ["The bus takes fifteen minutes."] },
  "en-a2-09": {
    tier: "sentence",
    targets: ["Sam knows the person who left the bag."],
  },
  "en-a2-10": {
    tier: "sentence",
    targets: ["Could you write the time here, please?"],
  },
  "en-a2-11": {
    tier: "sentence",
    targets: ["Subject: Saturday reading group — eight people."],
  },
  "en-a2-12": {
    tier: "sentence",
    targets: ["We have already confirmed this booking."],
  },
  "en-b1-01": {
    tier: "sentence",
    targets: ["She was cycling when she saw the crowd."],
  },
  "en-b1-02": { tier: "sentence", targets: ["I have repaired several lamps."] },
  "en-b1-03": {
    tier: "sentence",
    targets: ["We are leaving at nine on Saturday."],
  },
  "en-b1-04": {
    tier: "sentence",
    targets: ["If it rains, we will use the hall."],
  },
  "en-b1-05": {
    tier: "sentence",
    targets: ["The woman who made the map lives next door."],
  },
  "en-b1-06": { tier: "sentence", targets: ["We should discuss the rota."] },
  "en-b1-07": {
    tier: "sentence",
    targets: ["Emma said that she was looking for another venue."],
  },
  "en-b1-08": {
    tier: "sentence",
    targets: ["The sheets are checked before use."],
  },
  "en-b1-09": {
    tier: "sentence",
    targets: [
      "In my view, the trial should continue because it gives us useful experience.",
    ],
  },
  "en-b1-10": {
    tier: "sentence",
    targets: ["Could you send the slides by Thursday?"],
  },
  "en-b1-11": { tier: "sentence", targets: ["Is there a room tonight?"] },
  "en-b1-12": { tier: "sentence", targets: ["We held the event on Saturday."] },
  "en-b2-01": {
    tier: "sentence",
    targets: ["The library has changed its signs."],
  },
  "en-b2-02": {
    tier: "sentence",
    targets: ["If we owned a van, we could reach more residents."],
  },
  "en-b2-03": {
    tier: "sentence",
    targets: ["The box is believed to have arrived through a merchant."],
  },
  "en-b2-04": {
    tier: "sentence",
    targets: [
      "A corrected version must have existed when the handouts were printed.",
    ],
  },
  "en-b2-05": {
    tier: "sentence",
    targets: ["Although more students joined, participation was uneven."],
  },
  "en-b2-06": {
    tier: "sentence",
    targets: ["The results suggest improved focus among respondents."],
  },
  "en-b2-07": {
    tier: "sentence",
    targets: ["Nevertheless, households do not have equal resources."],
  },
  "en-b2-08": {
    tier: "sentence",
    targets: ["We need to know what is essential before we push back."],
  },
  "en-b2-09": {
    tier: "sentence",
    targets: [
      "The guide reports increased foot traffic during the opening weekend.",
    ],
  },
  "en-b2-10": {
    tier: "sentence",
    targets: [
      "Total use fell from 1,200 to 900 kilowatt-hours, a decrease of twenty-five per cent.",
    ],
  },
  "en-b2-11": {
    tier: "sentence",
    targets: [
      "Of the three options, the existing seminar room is the most practical for a limited trial.",
    ],
  },
  "en-b2-12": {
    tier: "sentence",
    targets: [
      "Although online sessions reduce travel, they may leave internet barriers unresolved.",
    ],
  },
  "en-c1-01": {
    tier: "sentence",
    targets: ["The rise may reflect shorter loans."],
  },
  "en-c1-02": {
    tier: "sentence",
    targets: [
      "Although overlap helps, a uniform rule may distribute costs unevenly.",
    ],
  },
  "en-c1-03": {
    tier: "sentence",
    targets: [
      "Weekly visits increased, although daily averages were unchanged.",
    ],
  },
  "en-c1-04": {
    tier: "sentence",
    targets: ["Access is expected to improve if maintenance is completed."],
  },
  "en-c1-05": { tier: "sentence", targets: ["We posted the notice too late."] },
  "en-c1-06": {
    tier: "sentence",
    targets: [
      "The extension removes booking, whereas coordination improves the connection.",
    ],
  },
  "en-c1-07": {
    tier: "sentence",
    targets: ["Grace describes the building as dead space."],
  },
  "en-c1-08": {
    tier: "sentence",
    targets: ["Signe reports increased confidence, not tested accuracy."],
  },
  "en-c1-09": {
    tier: "sentence",
    targets: ["Leon is willing to accept limits on duration."],
  },
  "en-c1-10": {
    tier: "sentence",
    targets: ["Online use is subject to approval of the final captions."],
  },
  "en-c1-11": {
    tier: "sentence",
    targets: ["Repeated placement makes the departure feel final."],
  },
  "en-c1-12": {
    tier: "sentence",
    targets: [
      "The trial supports continuation for evaluation, not unconditional permanence.",
    ],
  },
  "en-c2-01": {
    tier: "sentence",
    targets: ["No decision will follow without a published response."],
  },
  "en-c2-02": {
    tier: "sentence",
    targets: ["Whether earlier notice was possible is under review."],
  },
  "en-c2-03": {
    tier: "sentence",
    targets: [
      "He generously relieved us of every decision, including our opinions.",
    ],
  },
  "en-c2-04": {
    tier: "sentence",
    targets: [
      "Some helped; that does not mean the whole neighbourhood benefited equally.",
    ],
  },
  "en-c2-05": {
    tier: "sentence",
    targets: [
      "By pruning, the director may mean reducing long-standing reservations.",
    ],
  },
  "en-c2-06": {
    tier: "sentence",
    targets: [
      "Among those who responded, eighty per cent reported completion.",
    ],
  },
  "en-c2-07": {
    tier: "sentence",
    targets: [
      "We would be glad to continue once everyone has had a chance to comment.",
    ],
  },
  "en-c2-08": {
    tier: "sentence",
    targets: [
      "She accepted a bounded trial while retaining her objection to permanent evening hours.",
    ],
  },
  "en-c2-09": {
    tier: "sentence",
    targets: [
      "Mara's certainty may repeat the habit the story has already questioned.",
    ],
  },
  "en-c2-10": {
    tier: "sentence",
    targets: [
      "Although a common queue can limit favouritism, access to that queue must also be examined.",
    ],
  },
  "en-c2-11": {
    tier: "sentence",
    targets: [
      "The report describes access benefits but has not assessed staffing costs.",
    ],
  },
  "en-c2-12": {
    tier: "sentence",
    targets: [
      "Four quiet sessions and one workshop use six staff-hours; four quiet sessions and two workshops need eight.",
    ],
  },
  "zh-1-01": { tier: "glyph", targets: ["你", "我", "好"] },
  "zh-1-02": { tier: "glyph", targets: ["人", "口", "日"] },
  "zh-1-03": { tier: "glyph", targets: ["是", "不", "学"] },
  "zh-1-04": { tier: "glyph", targets: ["家", "妈", "爸"] },
  "zh-1-05": { tier: "word", targets: ["今天", "明天"] },
  "zh-1-06": { tier: "word", targets: ["学校", "书店"] },
  "zh-1-07": { tier: "word", targets: ["昨天", "上课"] },
  "zh-1-08": { tier: "sentence", targets: ["我要一碗面。"] },
  "zh-1-09": { tier: "sentence", targets: ["从这里往前走。"] },
  "zh-1-10": { tier: "sentence", targets: ["我常常在食堂吃饭。"] },
  "zh-2-01": { tier: "word", targets: ["已经", "一本书"] },
  "zh-2-02": { tier: "word", targets: ["北京", "上海"] },
  "zh-2-03": { tier: "word", targets: ["作业", "词典"] },
  "zh-2-04": { tier: "sentence", targets: ["这本书比那本厚两厘米。"] },
  "zh-2-05": { tier: "sentence", targets: ["我会游泳。"] },
  "zh-2-06": { tier: "sentence", targets: ["我们坐地铁去旅馆。"] },
  "zh-2-07": { tier: "sentence", targets: ["这件有点大。"] },
  "zh-2-08": { tier: "sentence", targets: ["我从今天早上开始头疼。"] },
  "zh-2-09": { tier: "sentence", targets: ["她读得很清楚。"] },
  "zh-2-10": { tier: "sentence", targets: ["如果人太多，就晚一点吃饭。"] },
  "zh-3-01": { tier: "sentence", targets: ["资料找到了。"] },
  "zh-3-02": { tier: "sentence", targets: ["请搬进来。"] },
  "zh-3-03": { tier: "sentence", targets: ["第一章我看得完。"] },
  "zh-3-04": { tier: "sentence", targets: ["我把新书放到右边。"] },
  "zh-3-05": { tier: "sentence", targets: ["这一页被删掉了。"] },
  "zh-3-06": { tier: "sentence", targets: ["因为车站远，所以回家不方便。"] },
  "zh-3-07": { tier: "sentence", targets: ["如果下雨，我们就推迟。"] },
  "zh-3-08": { tier: "sentence", targets: ["谢谢邀请，不过我那天有安排。"] },
  "zh-3-09": { tier: "sentence", targets: ["是给新同学看，还是给老同学看？"] },
  "zh-3-10": { tier: "sentence", targets: ["因为下雨，活动推迟到星期日。"] },
  "zh-4-01": { tier: "sentence", targets: ["由于窗户维修，二楼暂时关闭。"] },
  "zh-4-02": {
    tier: "sentence",
    targets: ["既然教室已经确认，就保留上课时间。"],
  },
  "zh-4-03": { tier: "sentence", targets: ["我以为学校离车站很近。"] },
  "zh-4-04": { tier: "sentence", targets: ["与其每天坐车，不如住近一点。"] },
  "zh-4-05": {
    tier: "sentence",
    targets: ["并不是要求有手机，而是需要联系方式。"],
  },
  "zh-4-06": { tier: "sentence", targets: ["她一边听电话，一边查空位。"] },
  "zh-4-07": { tier: "sentence", targets: ["生活话题听得越来越好了。"] },
  "zh-4-08": {
    tier: "sentence",
    targets: ["课堂不但有示范，而且有练习时间。"],
  },
  "zh-4-09": { tier: "sentence", targets: ["只要材料齐全，就会收到回复。"] },
  "zh-4-10": { tier: "sentence", targets: ["由于困难不同，我们分别记录。"] },
  "zh-5-01": {
    tier: "sentence",
    targets: ["据本次调查，十七位回复者希望延长。"],
  },
  "zh-5-02": { tier: "sentence", targets: ["贵的未必最合适。"] },
  "zh-5-03": {
    tier: "sentence",
    targets: ["一方面要练口语，另一方面也要尊重安静学习。"],
  },
  "zh-5-04": {
    tier: "sentence",
    targets: ["提醒本来为了帮助，连续打断反而让她更难表达。"],
  },
  "zh-5-05": {
    tier: "sentence",
    targets: ["只要中午前确认文件，就能按时打印。"],
  },
  "zh-5-06": {
    tier: "sentence",
    targets: ["直到核对邮戳，她才发现卡片晚到了。"],
  },
  "zh-5-07": {
    tier: "sentence",
    targets: ["我曾协助登记读者并整理常见问题。"],
  },
  "zh-5-08": { tier: "sentence", targets: ["车站仿佛换了一种说话方式。"] },
  "zh-5-09": { tier: "sentence", targets: ["周日再看看，尚未确认。"] },
  "zh-5-10": {
    tier: "sentence",
    targets: ["展示固然要尊重选择，但口语练习也不能忽略。"],
  },
  "zh-6-01": {
    tier: "sentence",
    targets: ["即使分数增加，也不能只归因于卡片。"],
  },
  "zh-6-02": { tier: "sentence", targets: ["只有三项都完成，才可提交入列。"] },
  "zh-6-03": { tier: "sentence", targets: ["她常改信，似乎怕给孩子压力。"] },
  "zh-6-04": { tier: "sentence", targets: ["在比对并记录之后，才标为完成。"] },
  "zh-6-05": {
    tier: "sentence",
    targets: ["收到第二版且范围确认后，我能按时检查语言。"],
  },
  "zh-6-06": {
    tier: "sentence",
    targets: ["就需要避免台阶的访客而言，南口是另一选择。"],
  },
  "zh-6-07": { tier: "sentence", targets: ["你说我又迟到，是指哪一次？"] },
  "zh-6-08": {
    tier: "sentence",
    targets: ["恐怕周三三点不方便，我四点以后才空。"],
  },
  "zh-6-09": { tier: "sentence", targets: ["卖时间的人竟让这么多时间停着。"] },
  "zh-6-10": {
    tier: "sentence",
    targets: ["确认两名值班者后，再公布试行日期。"],
  },
  "zh-7-01": { tier: "sentence", targets: ["点击次数未必反映理解程度。"] },
  "zh-7-02": {
    tier: "sentence",
    targets: ["凡参加本轮评阅的稿件，均须按时提交。"],
  },
  "zh-7-03": {
    tier: "sentence",
    targets: ["三年未回固然值得解释，却不证明全无记忆。"],
  },
  "zh-7-04": {
    tier: "sentence",
    targets: ["我不是不愿意分享，而是想先确认语境。"],
  },
  "zh-7-05": {
    tier: "sentence",
    targets: ["水没有作出承诺；换言之，送达仍未确定。"],
  },
  "zh-7-06": {
    tier: "sentence",
    targets: ["合格率由百分之六十升至百分之七十五。"],
  },
  "zh-7-07": {
    tier: "sentence",
    targets: ["听你的意思，下次不用带东西，对吗？"],
  },
  "zh-7-08": {
    tier: "sentence",
    targets: ["鉴于周一晚无法参加，烦请说明转班条件。"],
  },
  "zh-7-09": {
    tier: "sentence",
    targets: ["诚然，准确很重要；然而，反馈时机还需协商。"],
  },
  "zh-7-10": {
    tier: "sentence",
    targets: ["试行以场地确认及还原安排可行为前提。"],
  },
  "zh-8-01": {
    tier: "sentence",
    targets: ["与评论相较，叙述者的口吻更有保留。"],
  },
  "zh-8-02": {
    tier: "sentence",
    targets: ["一味删掉犹疑，反而改变了原句的语气。"],
  },
  "zh-8-03": {
    tier: "sentence",
    targets: ["我所说的统一，是指格式，而不是结论。"],
  },
  "zh-8-04": {
    tier: "sentence",
    targets: ["仅凭平均成绩，尚不足以说明原因。"],
  },
  "zh-8-05": {
    tier: "sentence",
    targets: ["公平不仅在于规则相同，更在于实际机会。"],
  },
  "zh-8-06": { tier: "sentence", targets: ["机器倒真是快，任务却未完成。"] },
  "zh-8-07": { tier: "sentence", targets: ["所谓同名，并非外观始终相同。"] },
  "zh-8-08": {
    tier: "sentence",
    targets: ["除非看到完整稿，否则不能确认定稿。"],
  },
  "zh-8-09": {
    tier: "sentence",
    targets: ["就全城比例而言，十次访问不足以定论。"],
  },
  "zh-8-10": {
    tier: "sentence",
    targets: ["由两段对话出发，我们比较同句异境。"],
  },
  "zh-9-01": {
    tier: "sentence",
    targets: ["与其说空位意味着遗忘，不如说它保留了新的可能。"],
  },
  "zh-9-02": {
    tier: "sentence",
    targets: ["把未标出当不存在，无异于混淆记录与现实。"],
  },
  "zh-9-03": {
    tier: "sentence",
    targets: ["文章既保留抱怨，也写出后来的一次询问。"],
  },
  "zh-9-04": {
    tier: "sentence",
    targets: ["烦请确认周四十四时能否使用北侧小桌。"],
  },
  "zh-9-05": {
    tier: "sentence",
    targets: ["新版页码已改，还用旧数，这不是刻舟求剑吗？"],
  },
  "zh-9-06": {
    tier: "sentence",
    targets: ["解释百分比的前提在于说清分母与所问内容。"],
  },
  "zh-9-07": {
    tier: "sentence",
    targets: ["他的支持以现有版本仍可查阅为前提。"],
  },
  "zh-9-08": {
    tier: "sentence",
    targets: ["姜所谓可追溯，是指能核原稿，并非全部原件公开。"],
  },
  "zh-9-09": {
    tier: "sentence",
    targets: ["诚然，身份仍未交代；然而，两次动作并不相同。"],
  },
  "zh-9-10": {
    tier: "sentence",
    targets: ["据许禾信中所述，两篇的使用仍有条件。"],
  },
};
