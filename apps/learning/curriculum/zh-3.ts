import type { Course } from "../../../packages/contracts/index.js";
import type { ContentLesson, ContentQuestion } from "../content-types.js";
import { withFullThirdBandRendition } from "./zh-3-renditions.js";

type Tri = [string, string, string];
type Unit = NonNullable<ContentLesson["unit"]>;
const l = ([vi, en, zh]: Tri) => ({ vi, en, zh });
const vocab = (rows: string): ContentLesson["vocabulary"] =>
  rows.split(";").map((row) => {
    const [term, pinyin, vi, en, zh] = row.split("|");
    return {
      term: term!,
      pinyin: pinyin!,
      meaning: { vi: vi!, en: en!, zh: zh! },
    };
  });
const point = (
  title: Tri,
  explanation: Tri,
  examples: [string, string, string, string, string][],
): Unit["teachingPoints"][number] => ({
  title: l(title),
  explanation: l(explanation),
  examples: examples.map(([text, pinyin, vi, en, zh]) => ({
    text,
    pinyin,
    translation: { vi, en, zh },
  })),
});
const pron = (
  text: string,
  pinyin: string,
  guide: Tri,
): Unit["pronunciation"][number] => ({ text, pinyin, guide: l(guide) });
const choice = (
  prompt: string,
  options: string[],
  answer: string,
  feedback: string,
): Omit<ContentQuestion, "id"> => ({
  prompt,
  options,
  answer,
  feedback,
  type: "choice",
  skill: "reading",
});
const typing = (
  prompt: string,
  answer: string,
  feedback: string,
): Omit<ContentQuestion, "id"> => ({
  prompt,
  answer,
  feedback,
  type: "typing",
  skill: "typing",
});
const task = (
  kind: "writing" | "speaking",
  prompt: Tri,
  model: string,
  content: Tri,
  form: Tri,
): Unit["tasks"][number] => ({
  id: kind,
  kind,
  prompt: l(prompt),
  model,
  minLength: 50,
  maxLength: 280,
  lengthUnit: "characters",
  rubric: [
    l(content),
    l(form),
    l(
      kind === "writing"
        ? [
            "Viết câu rõ nghĩa và dùng dấu câu; đọc lại bằng cách che mẫu.",
            "Write understandable sentences with punctuation; reread with the model hidden.",
            "句意清楚，使用标点；遮住范文后检查。",
          ]
        : [
            "Đọc rõ âm tiết và thanh điệu; dừng ở ranh giới câu, không cần bắt chước tốc độ mẫu.",
            "Keep syllables and tones clear; pause at sentence boundaries without copying the model's speed.",
            "音节与声调清楚，在句末停顿，不必模仿范例速度。",
          ],
    ),
  ],
});
type Draft = {
  title: Tri;
  text: string;
  translation: Tri;
  objectives: Tri[];
  points: Unit["teachingPoints"];
  vocabulary: ContentLesson["vocabulary"];
  questions: Omit<ContentQuestion, "id">[];
  pronunciation: Unit["pronunciation"];
  tasks: Unit["tasks"];
  review: Tri[];
};
const make = (draft: Draft, index: number): ContentLesson => {
  const id = "zh-3-" + String(index + 1).padStart(2, "0");
  return {
    id,
    courseId: "zh-3",
    title: l(draft.title),
    skill: "reading",
    level: 3,
    minutes: 35,
    position: index + 1,
    version: 1,
    text: draft.text,
    audioLocale: "zh-CN",
    explanation: draft.points[0]!.explanation,
    vocabulary: draft.vocabulary,
    questions: draft.questions.map((question, number) => ({
      ...question,
      ...(question.options
        ? {
            options: question.options
              .slice((index + number) % question.options.length)
              .concat(
                question.options.slice(
                  0,
                  (index + number) % question.options.length,
                ),
              ),
          }
        : {}),
      id: id + "-q" + (number + 1),
    })),
    unit: {
      band: "Chinese 3",
      objectives: draft.objectives.map(l),
      readingTranslation: l(draft.translation),
      teachingPoints: draft.points,
      pronunciation: draft.pronunciation,
      tasks: draft.tasks.map((value) => ({
        ...value,
        id: id + "-" + value.kind,
      })),
      review: draft.review.map(l),
      sources: [
        {
          title:
            "GF0025-2021: Ministry of Education authoring reference; no certification or exam equivalence",
          url: "https://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/202103/t20210329_523304.html",
        },
      ],
    },
  };
};

export const course: Course = {
  id: "zh-3",
  language: "zh",
  title: l([
    "Tiếng Trung 3: kết quả và giao tiếp có lý do",
    "Chinese 3: outcomes and reasoned communication",
    "中文三级：结果与有理有据的交流",
  ]),
  description: l([
    "Đọc tình huống dài hơn, trình bày kết quả, xử lý hiểu nhầm và xây dựng kế hoạch có điều kiện.",
    "Read longer situations, explain outcomes, repair misunderstandings and build conditional plans.",
    "阅读较长情境，说明结果、澄清误会并制定有条件的计划。",
  ]),
  level: "Chinese 3",
  lessonCount: 10,
  script: "Simplified",
};

export const initialLessons: ContentLesson[] = (
  [
    {
      title: [
        "Làm rồi có đạt kết quả chưa?",
        "Did the action achieve its result?",
        "动作与结果",
      ],
      text: "周五下午，安和林月准备交小组报告。林：资料找到了吗？安：找到了，可是还没看完。昨天我写错了一个日期，今天已经改好了。林：我听见老师说三点以前交，你听清楚了吗？安：我只听见‘三点’，没听清楚是今天还是明天。我们先问一下吧。老师：今天三点交电子版，下周再交纸质版。林：现在两点，我们能先检查表格。安：我把图片放在另一个文件里了，一时没找到。林：别急，按名字找找。安：找到了！原来我把‘河边’写成了‘河旁’。林：内容基本写好了，但是结尾还没有写完。安：我们分工吧，你检查数字，我补结尾。两点半，两人再次核对要求，把报告发给老师，并保留了一份副本。",
      translation: [
        "Chiều thứ sáu An và Lâm chuẩn bị nộp báo cáo. An tìm được tài liệu nhưng chưa đọc xong; ngày viết sai đã sửa. Họ chỉ nghe được mốc ba giờ nên hỏi lại: hôm nay nộp bản điện tử, tuần sau bản giấy. Còn một giờ, họ kiểm tra bảng, tìm ảnh bị lưu dưới tên khác và chia việc: Lâm kiểm tra số, An hoàn tất kết. Hai giờ rưỡi họ đối chiếu yêu cầu, gửi báo cáo và giữ bản sao.",
        "On Friday An and Lin prepare their report. An found the sources but has not finished reading; an incorrect date is fixed. They heard three o'clock without understanding the full deadline, so they clarify: digital today, paper next week. They find an image saved under an unexpected name, divide checking and conclusion writing, then verify the requirements, send the report and retain a copy at two thirty.",
        "安和林月区分找资料、读资料、改日期与完成报告等不同结果。他们没听清完整截止要求，主动向老师确认，随后找回图片、分工检查和补写结尾。两点半核对要求后提交电子版并留存副本，纸质版下周交。",
      ],
      objectives: [
        [
          "Phân biệt đã làm một hành động với đạt kết quả của hành động đó.",
          "Distinguish doing an action from achieving its result.",
          "区分动作发生与结果实现。",
        ],
        [
          "Báo cáo kết quả và hỏi lại yêu cầu chưa nghe rõ.",
          "Report outcomes and clarify partially heard instructions.",
          "报告结果，并确认没听清的要求。",
        ],
      ],
      points: [
        point(
          ["Bổ ngữ kết quả", "Result complements", "结果补语"],
          [
            "Động từ + 完/好/错/到 cho biết kết quả cụ thể: 看完 đọc hết, 改好 sửa ổn, 写错 viết sai, 找到 tìm thấy. 找了 không tự bảo đảm 找到了. 好 thường gợi trạng thái đạt yêu cầu; 完 nhấn mạnh kết thúc phạm vi công việc, không tự chứng minh chất lượng.",
            "Verb + 完/好/错/到 specifies a result: finish reading, fix successfully, write incorrectly, find. 找了 alone does not guarantee 找到了. 好 commonly signals a satisfactory state; 完 marks completion of the relevant task without guaranteeing quality.",
            "动词后加完、好、错、到等结果补语，说明动作达到什么结果。找了不保证找到了；好常表示达到合适状态，完强调所说范围内的完成，不等于质量一定好。",
          ],
          [
            [
              "资料找到了。",
              "Zīliào zhǎo dào le.",
              "Đã tìm thấy tài liệu.",
              "The materials have been found.",
              "到说明寻找有了结果。",
            ],
            [
              "结尾还没写完。",
              "Jiéwěi hái méi xiě wán.",
              "Phần kết chưa viết xong.",
              "The conclusion is not finished yet.",
              "完表示完成，没否定结果实现。",
            ],
          ],
        ),
        point(
          [
            "Nghe thấy và nghe rõ",
            "Hearing and understanding clearly",
            "听见与听清楚",
          ],
          [
            "听见 có âm thanh lọt tai; 听清楚 là nghe rõ nội dung. 没听清楚 mô tả lần nghe chưa đạt kết quả, khác 听不清楚 nói trở ngại khi nghe. Hỏi lại phần thiếu cụ thể giúp tránh đoán sai hạn nộp. Phủ định sự đạt kết quả thường dùng 没 + động từ bổ ngữ và không giữ 了.",
            "听见 means hearing a sound; 听清楚 means hearing its content clearly. 没听清楚 reports an unsuccessful instance, while 听不清楚 describes a hearing difficulty. Ask about the missing detail rather than guessing. Negated result attainment normally uses 没 plus verb-complement without 了.",
            "听见表示听到了声音，听清楚表示内容辨认清楚。没听清楚说明这次结果未实现，听不清楚说明听的困难。询问缺失细节能避免猜错截止时间；没否定结果时一般不带了。",
          ],
          [
            [
              "我听见了，但是没听清楚。",
              "Wǒ tīng jiàn le, dànshì méi tīng qīngchu.",
              "Tôi nghe thấy nhưng chưa nghe rõ.",
              "I heard it but did not hear it clearly.",
              "区分声音进入耳朵与内容清楚。",
            ],
            [
              "请问，是今天三点吗？",
              "Qǐngwèn, shì jīntiān sān diǎn ma?",
              "Xin hỏi, là ba giờ hôm nay phải không?",
              "Is that three o'clock today, please?",
              "针对日期确认，不只重复整个问题。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "报告|bàogào|báo cáo|report|说明情况的材料;资料|zīliào|tài liệu|materials|供学习或研究的信息;找到|zhǎo dào|tìm thấy|find|寻找取得结果;看完|kàn wán|đọc xong|finish reading|完成阅读;改好|gǎi hǎo|sửa ổn|fix successfully|修改达到要求;写错|xiě cuò|viết sai|write incorrectly|书写产生错误;听见|tīng jiàn|nghe thấy|hear|听到声音;听清楚|tīng qīngchu|nghe rõ|hear clearly|辨认清楚内容;表格|biǎogé|bảng biểu|table|按行列组织的信息;结尾|jiéwěi|phần kết|ending|最后部分;电子版|diànzǐbǎn|bản điện tử|digital version|数字形式的版本;纸质版|zhǐzhìbǎn|bản giấy|paper version|纸上印写的版本;核对|héduì|đối chiếu|cross-check|比较并检查一致性;副本|fùběn|bản sao|copy|另外保存的一份",
      ),
      questions: [
        choice(
          "今天三点以前需要交什么？",
          ["电子版", "纸质版", "两种都交"],
          "电子版",
          "老师明确说今天交电子版，下周交纸质版。",
        ),
        choice(
          "为什么他们先问老师？",
          ["日期没听清楚", "完全没听见声音", "不知道老师姓名"],
          "日期没听清楚",
          "安听到了三点，却没辨认今天还是明天。",
        ),
        choice(
          "两人怎样分工？",
          ["林查数字，安补结尾", "安查数字，林找车", "老师写结尾，两人等"],
          "林查数字，安补结尾",
          "对话最后明确分工，再一起核对。",
        ),
        choice(
          "‘找了资料’一定表示什么？",
          ["做过寻找动作", "肯定找到了", "肯定看完了"],
          "做过寻找动作",
          "只有动作发生，不保证找到或看完。",
        ),
        choice(
          "选择否定已完成结果的说法。",
          ["我没写完。", "我不想写完。", "我写完了。"],
          "我没写完。",
          "没否定结果实现，通常不保留动作了。",
        ),
        choice(
          "完成全文却质量有问题，更适合怎样说？",
          ["写完了，但没写好", "没写完，但写过", "找到了，还没开始写"],
          "写完了，但没写好",
          "完和好分别说明完成范围与满意结果。",
        ),
        typing(
          "补全：我听见了，可是没听___。只写缺少的两个字。",
          "清楚",
          "听清楚表示辨认清楚所听内容。",
        ),
      ],
      pronunciation: [
        pron("找到；改好", "zhǎo dào; gǎi hǎo", [
          "Giữ zhao và dao thành hai âm tiết, không biến bổ ngữ thành hậu tố không rõ tiếng. 改好 ghi gǎi hǎo, khi nối hai thanh ba thường nghe gái hǎo.",
          "Keep zhao and dao as distinct syllables. 改好 has citation gǎi hǎo and normally connected gái hǎo under third-tone sandhi.",
          "找到保持两个音节清楚；改好本调gǎi hǎo，连读通常为gái hǎo。",
        ]),
        pron("清楚；电子版", "qīngchu; diànzǐbǎn", [
          "Âm chu trong 清楚 thường nhẹ; vẫn cần phần âm rõ. 子 và 版 ở đây ghi thanh ba theo bản điệu; đừng suy mọi 子 đều đọc nhẹ.",
          "The second syllable of 清楚 is commonly neutral-toned but remains audible. 子 and 版 have citation third tones here; 子 is not always neutral.",
          "清楚的chu通常读轻声，但不能省掉；电子版的子和版本调为三声，不能把所有子都读轻声。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết bản cập nhật công việc: đã đạt hai kết quả, một việc chưa xong và một yêu cầu cần hỏi lại.",
            "Write a progress update with two achieved results, an unfinished task and an instruction to clarify.",
            "写进度信息，说明两项已实现结果、一项未完成任务及需确认的要求。",
          ],
          "资料已经找到了，日期也改好了，可是结尾还没写完。我听见老师说三点交，没听清楚是哪一天。我们先确认时间，再分工检查。林月核对数字，我补结尾，最后一起发电子版。",
          [
            "Có kết quả, phần còn thiếu, câu xác nhận và bước tiếp theo.",
            "Include outcomes, a gap, clarification and next action.",
            "有结果、缺项、确认问题及下一步。",
          ],
          [
            "Dùng ít nhất ba bổ ngữ đúng nghĩa và 没 cho kết quả chưa đạt.",
            "Use at least three meaningful result complements and 没 for a result not attained.",
            "正确使用至少三个结果补语，未实现结果用没。",
          ],
        ),
        task(
          "speaking",
          [
            "Báo cho bạn tình trạng báo cáo và hỏi chính xác hạn nộp chưa nghe rõ.",
            "Brief a partner on the report and clarify the exact deadline you missed.",
            "向同伴说明报告情况，并确认没听清的具体截止要求。",
          ],
          "我找到了资料，也改好了日期，但是报告还没写完。我只听见三点，没有听清楚今天还是明天。请问，今天交电子版吗？确认以后，我补结尾，你检查数字，我们两点半再核对一次。",
          [
            "Tách phần nghe được với phần chưa rõ và phân công khả thi.",
            "Separate what was heard from what remains unclear and propose workable roles.",
            "区分听到与未听清的信息，分工可行。",
          ],
          [
            "Phân biệt 完, 好, 到; dùng câu hỏi để sửa thiếu thông tin.",
            "Distinguish 完, 好 and 到 and use a question to repair missing information.",
            "区分完、好、到，用提问补全缺失信息。",
          ],
        ),
      ],
      review: [
        [
          "Đổi ‘chưa tìm thấy’ thành ‘tìm thấy nhưng chưa đọc xong’ và kiểm tra bổ ngữ.",
          "Change not found into found but not finished reading and recheck complements.",
          "把未找到改为找到但未读完，检查补语。",
        ],
        [
          "Ngày sau nhắc lại hạn bản điện tử và bản giấy mà không xem bài.",
          "Recall the separate digital and paper deadlines tomorrow without the text.",
          "隔天不看课文回忆两种版本的不同期限。",
        ],
      ],
    },
    {
      title: [
        "Đi về phía người nói",
        "Movement relative to the speaker",
        "以说话位置看方向",
      ],
      text: "周六上午，学校准备开放阅读室。李老师站在阅读室门口，安在走廊里。老师：请把门外那箱书搬进来，放在窗边。安：好的。我先拿两本进去，可以吗？老师：可以。我在里面等你。林月从楼下走上来，手里拿着海报。林：海报拿上来了，贴在哪里？老师：先拿出来看看，不要急着贴。安走出阅读室去找胶带，过了几分钟又回来了。安：办公室没人，胶带没找到，不过管理员说他会送过来。林：我下去接新同学，你们先整理书。老师：好，回来以后请告诉他们不要把饮料带进来。安：我已经把旧海报取下来了，新的可以贴在这里。林下楼后打电话说：同学们还在校门口，我带他们上去。老师：好的，我们在楼上等。大家十点一起检查了入口和通道，确保箱子不挡路。",
      translation: [
        "Sáng thứ bảy phòng đọc được chuẩn bị mở. Cô đứng trong/ngay cửa phòng, nhờ An mang thùng sách vào. Lâm mang áp phích lên từ tầng dưới; cô yêu cầu lấy ra xem trước. An ra tìm băng dính rồi quay về, chưa tìm được nhưng người quản lý sẽ đưa đến. Lâm xuống đón bạn mới, ở dưới nói sẽ dẫn họ lên; cô ở trên đợi. Họ kiểm tra lối vào và lối đi lúc mười giờ để thùng không chắn đường.",
        "On Saturday the reading room is prepared for opening. The teacher asks An to bring books inside. Lin comes upstairs with a poster, which they inspect before putting up. An goes out for tape and returns without finding any; a caretaker will bring some. Lin goes down to meet newcomers and, speaking from downstairs, says she will take them up. The teacher waits upstairs. At ten everyone checks that boxes do not obstruct access.",
        "阅读室准备开放，人物在楼内外、楼上楼下移动。老师在室内说搬进来，安从走廊说拿进去；林月在楼下说带同学上去，老师在楼上等待。大家先查看海报、整理书并联系管理员，最后检查通道，避免箱子挡路。",
      ],
      objectives: [
        [
          "Chọn 来/去 dựa vào điểm quy chiếu của người nói.",
          "Choose 来 or 去 using the speaker's reference point.",
          "按说话者的参照位置选择来或去。",
        ],
        [
          "Mô tả hướng và thứ tự chuyển đồ, đón người.",
          "Describe directions and the sequence of moving items and meeting people.",
          "说明搬物与接人的方向和顺序。",
        ],
      ],
      points: [
        point(
          ["Bổ ngữ xu hướng", "Directional complements", "趋向补语"],
          [
            "进/出/上/下/回 kết hợp 来 hoặc 去: 进来 hướng vào điểm người nói đang lấy làm mốc, 进去 hướng vào xa điểm ấy. 来 và 去 không đơn thuần là ‘đến’ và ‘đi’ trên bản đồ; cùng đường đi có thể đổi từ theo vị trí nói. Giữ một mốc nhất quán khi kể.",
            "进/出/上/下/回 combine with 来 or 去. 进来 moves inward towards the adopted speaker reference point; 进去 inward away from it. The same route may take different words when the speaker changes position. Maintain a clear reference point when narrating.",
            "进出上下回可与来去组成趋向补语。进来朝说话参照点进入，进去朝远离参照点的方向进入。同一条路线因说话位置不同而选词不同，叙述时要保持参照点清楚。",
          ],
          [
            [
              "请搬进来。",
              "Qǐng bān jìn lái.",
              "Hãy chuyển vào đây.",
              "Please bring it in here.",
              "说话者在里面，以自己所在处为参照。",
            ],
            [
              "我带他们上去。",
              "Wǒ dài tāmen shàng qù.",
              "Tôi dẫn họ lên đó.",
              "I will take them upstairs.",
              "说话者在楼下，往楼上移动。",
            ],
          ],
        ),
        point(
          ["Địa điểm và đồ vật", "Places and moved objects", "地点与移动对象"],
          [
            "Khi đích đến là nơi chốn, mẫu thường gặp là 走进教室来/去: địa điểm đứng sau 进, trước 来/去. Với đồ vật, 拿出来 là mẫu hữu dụng; vị trí tân ngữ có nhiều khả năng, trước mắt luyện 拿出书来 hoặc 把书拿出来 theo ngữ cảnh. 不要 + câu động từ đưa chỉ dẫn tránh hành động.",
            "With a place destination, a useful pattern is 走进教室来/去: the place follows 进 and precedes 来/去. For objects practise 拿出书来 or 把书拿出来 in context; object placement has additional possibilities. 不要 plus a verb phrase gives an instruction to avoid an action.",
            "地点宾语常放在进等趋向成分后、来去前，如走进教室来。物品宾语位置有多种可能，先练拿出书来、把书拿出来。不要加动词短语表示避免某动作的指示。",
          ],
          [
            [
              "他走进教室来。",
              "Tā zǒu jìn jiàoshì lái.",
              "Anh ấy đi vào lớp nơi tôi ở.",
              "He comes into the classroom here.",
              "地点教室放在进与来之间。",
            ],
            [
              "不要把饮料带进来。",
              "Bù yào bǎ yǐnliào dài jìn lái.",
              "Đừng mang đồ uống vào đây.",
              "Do not bring drinks in here.",
              "说话者以室内为参照，要求不带入。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "走廊|zǒuláng|hành lang|corridor|连接房间的通道;搬|bān|chuyển vật|move carry|移动较大物品;进来|jìn lái|vào đây|come in|朝参照点进入;进去|jìn qù|vào đó|go in|离开参照点进入;上来|shàng lái|lên đây|come up|向上接近参照点;下去|xià qù|xuống đó|go down|向下远离参照点;回来|huí lái|quay về đây|come back|返回参照处;拿出来|ná chū lái|lấy ra|take out|由内部取出;海报|hǎibào|áp phích|poster|张贴的宣传材料;胶带|jiāodài|băng dính|tape|用来粘贴的带子;管理员|guǎnlǐyuán|người quản lý|caretaker|负责管理的人;入口|rùkǒu|lối vào|entrance|进入的地方;通道|tōngdào|lối đi|passageway|供人通行的路线;挡路|dǎng lù|chắn đường|block the way|妨碍通行",
      ),
      questions: [
        choice(
          "老师说‘搬进来’，她以哪里为参照？",
          ["阅读室里面", "楼下校门", "校外车站"],
          "阅读室里面",
          "老师在阅读室等安，以室内为参照。",
        ),
        choice(
          "安出去做什么？",
          ["找胶带", "接新同学", "买饮料"],
          "找胶带",
          "安出去找胶带，林月下楼接人。",
        ),
        choice(
          "十点大家检查什么？",
          ["入口和通道", "所有同学的成绩", "下周的车票"],
          "入口和通道",
          "他们检查箱子有没有挡路。",
        ),
        choice(
          "你站在楼下，带朋友去楼上的房间，怎样说？",
          ["带他们上去", "带他们下来", "带他们出去"],
          "带他们上去",
          "从楼下说，向上并远离当前参照处，用上去。",
        ),
        choice(
          "选择地点位置合适的句子。",
          ["他走进教室来。", "他走进来教室。", "他教室来走进。"],
          "他走进教室来。",
          "地点宾语在进后、来前。",
        ),
        choice(
          "想阻止饮料进入室内，怎样说？",
          ["不要把饮料带进来。", "没有饮料带进来吧。", "不把来饮料进去。"],
          "不要把饮料带进来。",
          "不要表达禁止或劝阻，方向指向室内。",
        ),
        typing(
          "补全：安出门找东西，几分钟后又___了。只输入‘返回这里’的趋向词。",
          "回来",
          "回来表示返回当前参照处；回去需要不同参照点。",
        ),
      ],
      pronunciation: [
        pron("进来；进去", "jìn lái; jìn qù", [
          "j và q có cấu hình miệng tương tự nhưng q có luồng hơi bật rõ hơn; đặt bàn tay trước miệng so sánh, không đồng nhất q với chữ q của tiếng Việt.",
          "j and q share a similar place of articulation, with stronger aspiration for q. Compare airflow using a hand in front of the mouth; the Latin letters are not English sound values.",
          "j与q发音部位相近，q送气较强，可用手感受气流，不按其他语言的字母音来读。",
        ]),
        pron("拿出来；回来了", "ná chū lái; huí lái le", [
          "Đọc xu hướng nối với động từ thành một nhóm ý, vẫn phân biệt ba âm ná chū lái. 了 thường nhẹ; dấu Pinyin giữ bản điệu, tốc độ không được che mất 来/去.",
          "Group the directional phrase with its verb while preserving ná, chū and lái. 了 is normally light. Citation-tone spelling does not imply equal stress on every syllable.",
          "动词与趋向补语组成一个意义组，但音节要清楚。了通常轻读，本调标注不表示每音等重，不要因快读丢掉来去。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết hướng dẫn chuẩn bị phòng từ vị trí bên trong: chuyển sách vào, lấy áp phích ra, người đón bạn và kiểm tra lối đi.",
            "Write room setup instructions from inside: bring books in, inspect a poster, meet newcomers and check access.",
            "从室内位置写准备指示，包含搬书、查看海报、接人及检查通道。",
          ],
          "我在阅读室里面等你，请先把书搬进来，再把海报拿出来看看。林月下楼接同学，回来以后告诉大家不要带饮料进来。安出去找胶带，我们整理好书以后一起检查入口，别让箱子挡路。",
          [
            "Mốc vị trí rõ và có ít nhất bốn bước liên quan.",
            "Give a clear reference point and at least four related steps.",
            "参照位置清楚，至少四个相关步骤。",
          ],
          [
            "Dùng 来/去 phù hợp mốc và giữ câu chỉ dẫn rõ.",
            "Use 来/去 consistently with the reference point and clear instructions.",
            "来去与参照点一致，指示清楚。",
          ],
        ),
        task(
          "speaking",
          [
            "Bạn ở tầng dưới gọi người đang ở trên: báo đồ đã mang, người đang đón và việc sắp đi lên.",
            "From downstairs call someone upstairs: report items, people you are meeting and the next movement.",
            "从楼下打电话给楼上的人，说明物品、接人情况和接下来上楼的安排。",
          ],
          "老师，我现在在楼下，已经接到新同学了。海报刚才拿上去了，胶带还没有找到。我们先在门口等管理员，拿到胶带以后，我带同学们上去。请您看看通道，箱子会不会挡路？",
          [
            "Giữ vai và vị trí trong toàn đoạn, báo đủ tình trạng và kế hoạch.",
            "Maintain role and location and report both status and plan.",
            "全段角色位置一致，说明状态与计划。",
          ],
          [
            "Phân biệt 上去 từ tầng dưới với 上来 từ tầng trên.",
            "Distinguish 上去 said downstairs from 上来 said upstairs.",
            "区分楼下说上去与楼上说上来。",
          ],
        ),
      ],
      review: [
        [
          "Kể cùng đường đi từ vai cô giáo rồi từ vai Lâm, đổi 来/去 có lý do.",
          "Retell the same route as the teacher and as Lin, explaining 来/去 changes.",
          "从老师和林月视角重述同一路线，说明来去变化。",
        ],
        [
          "Vẽ ba vị trí và thử hướng dẫn bạn mà không nhìn bài.",
          "Draw three positions and give directions without the reading.",
          "画三个位置，不看课文给同伴指路。",
        ],
      ],
    },
    {
      title: [
        "Có thể đạt được kết quả không?",
        "Can the result be achieved?",
        "结果能不能实现",
      ],
      text: "林月报名参加学校的中文读书活动。安：这本书你看得懂吗？林：短句看得懂，长句有时候看不懂。我先找主题，再查几个关键词，不想每个字都查。安：明天以前看得完吗？林：整本看不完，但是活动只讨论第一章，二十页应该看得完。安：录音听得清楚吗？林：房间里太吵的时候听不清楚，戴耳机以后好多了。可是我听不懂人物为什么改变主意，需要再读那一段。安：我们今晚一起讨论吧，我七点有空。林：七点可以，我八点半要出去，来得及吗？安：一小时足够，我们只讨论两个问题。林：好，如果我说不出来，你先让我想一想，不要马上告诉我答案。安：没问题。活动开始前，两人写下仍然不明白的地方，准备向其他读者提问。",
      translation: [
        "Lâm đăng ký hoạt động đọc sách Trung. Cô hiểu câu ngắn nhưng đôi khi không hiểu câu dài nên tìm chủ đề rồi tra từ khóa. Không thể đọc cả sách trước ngày mai, song hai mươi trang chương đầu thì có thể. Tai nghe giúp nghe rõ âm trong phòng ồn nhưng chưa giúp hiểu lý do nhân vật đổi ý. Họ hẹn bảy giờ, có một giờ để bàn hai câu hỏi. Lâm muốn được thời gian suy nghĩ thay vì nghe đáp án ngay; cả hai ghi phần chưa rõ để hỏi độc giả khác.",
        "Lin joins a Chinese reading event. She understands short sentences, struggles with some long ones and checks key words after finding the theme. She cannot finish the whole book by tomorrow but can manage the required first twenty pages. Headphones make the audio clearer, yet she still does not understand a character's changed decision. They schedule one hour at seven to discuss two questions, allow thinking time and list unresolved points for other readers.",
        "林月区分看懂、看完、听清楚和听懂等不同目标。活动只要求第一章，因此整本看不完并不妨碍准备。耳机改善声音，却不能直接解决人物动机的理解。两人限定讨论范围、留出思考时间，并把未解决的问题留给其他读者。",
      ],
      objectives: [
        [
          "Dùng 得/不 giữa động từ và bổ ngữ để nói khả năng đạt kết quả.",
          "Use 得/不 between verb and complement to describe potential attainment.",
          "用动词与补语间的得或不表达结果实现的可能。",
        ],
        [
          "Nhận định phạm vi nhiệm vụ và đề nghị hỗ trợ phù hợp.",
          "Assess task scope and request suitable support.",
          "判断任务范围并提出合适的帮助请求。",
        ],
      ],
      points: [
        point(
          ["Bổ ngữ khả năng", "Potential complements", "可能补语"],
          [
            "看得懂 và 看不懂 chèn 得/不 giữa động từ và kết quả 懂. 看得完 nói có thể hoàn thành phạm vi, không phải đã hoàn thành. 没看完 nói thực tế chưa xong. Câu hỏi có thể là 看得懂吗 hoặc 看得懂看不懂; trước mắt dùng mẫu có 吗 cho rõ.",
            "看得懂 and 看不懂 insert 得/不 between the verb and result 懂. 看得完 means completion is possible, not already achieved. 没看完 reports actual non-completion. Ask 看得懂吗 or use the alternative form 看得懂看不懂; begin with the transparent 吗 pattern.",
            "得或不放在动词与结果补语之间，构成看得懂、看不懂等可能补语。看得完表示能够完成所说范围，不说明已完成；没看完报告实际未完成。可用吗问句或正反问句确认。",
          ],
          [
            [
              "第一章我看得完。",
              "Dì yī zhāng wǒ kàn de wán.",
              "Tôi có thể đọc xong chương đầu.",
              "I can finish the first chapter.",
              "说明在条件下完成的可能。",
            ],
            [
              "昨天我没看完。",
              "Zuótiān wǒ méi kàn wán.",
              "Hôm qua tôi chưa đọc xong.",
              "I did not finish yesterday.",
              "报告过去实际未完成。",
            ],
          ],
        ),
        point(
          [
            "Kỹ năng, điều kiện và thời gian",
            "Skills, conditions and time",
            "技能、条件与时间",
          ],
          [
            "会 thường nói kỹ năng đã học; 能 chỉ khả năng hay điều kiện rộng hơn; 听得懂 nêu đích hiểu nội dung. 听得清楚 chưa chắc 听得懂. 来得及/来不及 là cụm nói kịp/không kịp thời gian, không dựa vào chuyển động vật lý của 来. Nêu rõ phạm vi để đánh giá khả năng.",
            "会 often names learned skill; 能 expresses broader ability or conditions; 听得懂 names the goal of understanding. Clear audibility does not guarantee comprehension. 来得及/来不及 mean having or lacking enough time, without requiring physical movement. Specify scope when assessing feasibility.",
            "会常说明学会的技能，能表达较广的能力或条件，听得懂强调理解这一结果。听得清楚不保证听得懂。来得及、来不及说明时间够不够，不要求有实际移动。判断前应说清任务范围。",
          ],
          [
            [
              "声音听得清楚，意思听不懂。",
              "Shēngyīn tīng de qīngchu, yìsi tīng bu dǒng.",
              "Nghe rõ âm nhưng không hiểu ý.",
              "The sound is clear, but I cannot understand the meaning.",
              "区分声音辨认与意义理解。",
            ],
            [
              "一小时来得及吗？",
              "Yī xiǎoshí lái de jí ma?",
              "Một giờ có kịp không?",
              "Is one hour enough?",
              "询问时间是否足够。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "报名|bào míng|đăng ký|sign up|登记参加;读者|dúzhě|người đọc|reader|阅读作品的人;主题|zhǔtí|chủ đề|theme|主要讨论内容;关键词|guānjiàncí|từ khóa|key word|理解主题的重要词;章|zhāng|chương|chapter|书的一个部分;看得懂|kàn de dǒng|đọc hiểu được|can understand reading|阅读可理解;看不完|kàn bu wán|không đọc hết được|cannot finish reading|条件下难以读完;耳机|ěrjī|tai nghe|headphones|个人听音设备;改变|gǎibiàn|thay đổi|change|使情况不同;主意|zhǔyi|ý định|idea decision|打算或想法;来得及|lái de jí|kịp|have enough time|时间足够;足够|zúgòu|đủ|sufficient|达到所需数量;范围|fànwéi|phạm vi|scope|包含的界限;思考|sīkǎo|suy nghĩ|think|分析问题",
      ),
      questions: [
        choice(
          "读书活动要讨论多少？",
          ["第一章二十页", "整本书每一页", "所有人物的全部故事"],
          "第一章二十页",
          "范围仅第一章，不是整本书。",
        ),
        choice(
          "耳机改善什么，却没有直接解决什么？",
          [
            "声音清晰度；人物动机理解",
            "所有语法；阅读速度",
            "报名时间；交通问题",
          ],
          "声音清晰度；人物动机理解",
          "听清楚与听懂人物为什么改变主意不同。",
        ),
        choice(
          "林说不出来时希望安怎么做？",
          ["给她时间想", "马上告诉答案", "取消所有讨论"],
          "给她时间想",
          "她希望先思考，避免直接被告知答案。",
        ),
        choice(
          "表示有条件读完，哪句合适？",
          ["我看得完。", "我看完了。", "我没看完。"],
          "我看得完。",
          "得位于看和完之间，表示完成的可能。",
        ),
        choice(
          "报告昨天实际没完成，哪句合适？",
          ["昨天我没看完。", "昨天我不会读中文。", "昨天我看得完。"],
          "昨天我没看完。",
          "没是否定实际发生或达到的结果。",
        ),
        choice(
          "问是否时间足够，应选择什么？",
          ["来得及吗？", "会来吗？", "来到了吗？"],
          "来得及吗？",
          "来得及是有关时间是否足够的固定表达。",
        ),
        typing(
          "补全：房间太吵，录音听___清楚。只输入一个字。",
          "不",
          "听不清楚描述当前条件妨碍清晰辨听。",
        ),
      ],
      pronunciation: [
        pron("看得懂；听不懂", "kàn de dǒng; tīng bu dǒng", [
          "得 trong bổ ngữ khả năng đọc de nhẹ; 不 ở vị trí chèn này thường nhẹ trong lời nói, khác cách đọc từ điển bù riêng. Không nuốt mất âm nối phân biệt khả năng.",
          "得 is light de here; 不 in this inserted pattern is commonly unstressed bu, unlike isolated citation bù. Keep the linking syllable audible.",
          "可能补语中的得轻读de，不常轻读bu，与单读bù不同；要保留区分可能意义的连接音节。",
        ]),
        pron("来得及；来不及", "lái de jí; lái bu jí", [
          "Chia đều phần nghĩa chứ không đọc từng chữ với lực giống nhau; giữ lái và jí rõ, âm giữa nhẹ. Bản Pinyin ghi cách đọc thông thường của cụm.",
          "Keep lái and jí clear while making the middle syllable light. The Pinyin reflects the usual phrase reading rather than equal stress on each character.",
          "来与及读清楚，中间音节轻读，拼音表示常见词组读法，不是每字等重。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết kế hoạch đọc thực tế: phạm vi, hai khả năng, một trở ngại và cách xin hỗ trợ.",
            "Write a realistic reading plan with scope, two attainable goals, an obstacle and a help request.",
            "写可行阅读计划，说明范围、两项目标、障碍和帮助请求。",
          ],
          "明天的活动只讨论第一章，二十页我应该看得完。短句看得懂，长句有时看不懂，我先查关键词。录音太吵时听不清楚，可以换安静的地方。人物改变主意的原因还不明白，今晚请你和我讨论，不要直接告诉我答案。",
          [
            "Phạm vi hợp lý, trở ngại cụ thể và hỗ trợ đúng vấn đề.",
            "Set a reasonable scope, a concrete obstacle and suitable support.",
            "范围合理，障碍具体，求助对准问题。",
          ],
          [
            "Phân biệt kết quả chưa đạt 没… với khả năng 得/不.",
            "Distinguish actual non-attainment with 没 from potential 得/不.",
            "区分没表示实际未达成与得不表示可能性。",
          ],
        ),
        task(
          "speaking",
          [
            "Trao đổi với bạn về việc chuẩn bị trong một giờ và thương lượng hai câu hỏi.",
            "Discuss one-hour preparation and agree on two questions with a partner.",
            "与同伴商量一小时准备安排，确定两个问题。",
          ],
          "整本书今晚看不完，不过第一章我看得完。录音的声音听得清楚，可是有一段的意思听不懂。我们七点讨论两个问题，一小时应该来得及。如果我说不出来，请先让我想一想，我们再一起找证据。",
          [
            "Nêu được giới hạn, thời gian và cách phối hợp hỗ trợ.",
            "Explain limitations, timing and a cooperative support method.",
            "说明限制、时间及合作帮助方法。",
          ],
          [
            "Dùng ba cụm khả năng với kết quả đúng và nói câu điều kiện rõ.",
            "Use three potential phrases with appropriate results and a clear condition.",
            "至少三个可能补语搭配合适，条件句清楚。",
          ],
        ),
      ],
      review: [
        [
          "Đổi điều kiện từ ồn sang yên tĩnh rồi cập nhật 听不清楚 thành 听得清楚, không tự đổi thành 听得懂.",
          "Change noisy to quiet and update audibility without assuming comprehension.",
          "把嘈杂改为安静，只更新听清情况，不自动等同听懂。",
        ],
        [
          "Lập hai cột ‘thực tế hôm qua’ và ‘khả năng hôm nay’, chọn 没 hay 得/不.",
          "Make actual-yesterday and potential-today columns and choose 没 or 得/不.",
          "分昨日实际与今日可能两栏，选择没或得不。",
        ],
      ],
    },
    {
      title: [
        "Sắp xếp và xử lý một vật đã biết",
        "Handling an identified object",
        "处理已知的对象",
      ],
      text: "阅读室开放以后，李老师请安和林月整理借书区。老师：请把昨天借回来的书放到左边，把新书放到右边，先不要混在一起。林：这三本是谁的？安：是王同学的，他说下午来拿。林：那我把他的名字写在纸上，贴在书袋上。安：旧桌子挡住了入口，我想把它搬到窗边。老师：可以，不过先检查桌上的东西，别把水杯弄倒。林把杯子拿走以后，两人一起移动桌子。安：现在通道宽多了。我把椅子放回原处，你把借书名单再检查一遍，好吗？林：名单有一个名字写错了，我已经改好了。老师：很好。把门口的箱子也收好，保持入口畅通。安：这箱资料还要给新同学看，暂时放在架子下面，可以吗？老师：可以，记得说明里面是什么，不要让别人误以为是不要的东西。",
      translation: [
        "Sau khi phòng đọc mở, cô nhờ An và Lâm tổ chức chỗ mượn sách: sách trả hôm qua bên trái, sách mới bên phải. Ba quyển của bạn Vương sẽ được lấy chiều nay; Lâm ghi tên lên túi. Bàn cũ chắn cửa, họ dọn cốc rồi cùng chuyển bàn cạnh cửa sổ. An trả ghế về chỗ cũ, Lâm kiểm tra danh sách và sửa tên sai. Cô nhờ cất thùng ở cửa; An xin để tài liệu dưới kệ tạm cho người mới xem và phải dán chú thích để tránh bị hiểu là đồ bỏ.",
        "After opening, the teacher asks An and Lin to organize the borrowing area, separating returned and new books. Three books belong to Wang, who will collect them this afternoon, so Lin labels the bag. They clear a cup before moving a table that blocks the entrance. An returns the chairs and Lin corrects a name on the list. The teacher requests a clear entrance; a box needed by newcomers can stay under the shelf temporarily, with a label preventing anyone mistaking it for unwanted material.",
        "借书区需要分类、标记和清理。安和林月先确定物品身份，再移动桌椅、检查名单，避免弄倒杯子或挡住入口。资料箱仍有用途，老师允许暂放架下，但要求说明内容，以免其他人误解为废弃物。",
      ],
      objectives: [
        [
          "Dùng 把 để nêu một vật đã xác định và việc làm thay đổi nó.",
          "Use 把 for an identified object and its handling or change.",
          "用把说明已明确对象的处置或变化。",
        ],
        [
          "Đưa hướng dẫn sắp xếp có kết quả và đề phòng sai sót.",
          "Give setup instructions with outcomes and error precautions.",
          "给出有结果的整理指示并预防差错。",
        ],
      ],
      points: [
        point(
          ["Mẫu 把 cơ bản", "A basic 把 pattern", "基本把字句"],
          [
            "Chủ ngữ + 把 + vật xác định + động từ + phần kết quả/vị trí: 我把书放到左边. 把 làm vật được xử lý nổi bật; không dùng tùy ý với mọi động từ. Ở mẫu nhập môn này tránh 把书放 trơ động từ, bổ sung 放到哪里/放好. Vật thường đã rõ trong ngữ cảnh.",
            "Subject + 把 + identified object + verb + result/location: 我把书放到左边. 把 foregrounds the handled object; it is not available with every verb. In this introductory pattern avoid bare 把书放 and specify where or the result. The object is normally identifiable in context.",
            "主语加把、明确对象及含结果或位置的动词短语，如我把书放到左边。把强调对象的处置，不可随意搭配所有动词。入门先避免光说把书放，要补充放哪里或放好；对象通常由语境明确。",
          ],
          [
            [
              "我把新书放到右边。",
              "Wǒ bǎ xīn shū fàng dào yòubiān.",
              "Tôi đặt sách mới sang phải.",
              "I put the new books on the right.",
              "新书已在语境中明确，说明放置位置。",
            ],
            [
              "请把箱子收好。",
              "Qǐng bǎ xiāngzi shōu hǎo.",
              "Hãy cất thùng gọn.",
              "Please put the box away properly.",
              "好说明整理达到合适状态。",
            ],
          ],
        ),
        point(
          [
            "Phủ định và từ tình thái đứng trước 把",
            "Negation and modals before 把",
            "把前的否定与情态",
          ],
          [
            "不要/没/要/可以 thường đứng trước 把 trong các mẫu này: 不要把杯子弄倒; 我没把名单检查完. Không đặt 没 ngay sau tân ngữ để tạo phủ định kiểu 我把名单没检查. Nêu chưa hoàn tất không đồng nghĩa không làm chút nào; 检查完 thêm kết quả hoàn tất.",
            "In these patterns 不要/没/要/可以 precede 把: 不要把杯子弄倒, 我没把名单检查完. Do not place 没 immediately after the object as 我把名单没检查. Not finishing the check does not imply doing none of it; 完 adds completion.",
            "本课句式中不要、没、要、可以等放在把前，如不要把杯子弄倒、我没把名单检查完。不能照搬成我把名单没检查。未检查完不等于完全没检查，完说明完成结果。",
          ],
          [
            [
              "不要把水杯弄倒。",
              "Bù yào bǎ shuǐbēi nòng dǎo.",
              "Đừng làm đổ cốc nước.",
              "Do not knock over the cup.",
              "不要在把前，倒表示造成的结果。",
            ],
            [
              "我没把名单检查完。",
              "Wǒ méi bǎ míngdān jiǎnchá wán.",
              "Tôi chưa kiểm tra xong danh sách.",
              "I have not finished checking the list.",
              "没在把前，否定完成结果。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "整理|zhěnglǐ|sắp xếp|organize|使物品有序;借书区|jièshūqū|khu mượn sách|borrowing area|办理借书的区域;左边|zuǒbiān|bên trái|left side|左侧位置;右边|yòubiān|bên phải|right side|右侧位置;混|hùn|trộn|mix|使不同物品混合;书袋|shūdài|túi sách|book bag|装书的袋子;弄倒|nòng dǎo|làm đổ|knock over|使物体倒下;原处|yuánchù|chỗ cũ|original place|原来所在位置;名单|míngdān|danh sách tên|name list|记录姓名的表;畅通|chàngtōng|thông thoáng|unobstructed|通行无阻;暂时|zànshí|tạm thời|temporarily|短时间内;架子|jiàzi|kệ|shelf rack|支撑或摆放物品的结构;误以为|wù yǐwéi|hiểu lầm là|mistakenly think|作出错误判断;收好|shōu hǎo|cất gọn|put away properly|整理保存妥当",
      ),
      questions: [
        choice(
          "昨天借回来的书放在哪里？",
          ["左边", "右边", "门外地上"],
          "左边",
          "老师要求旧归还书与新书分开，分别放左右。",
        ),
        choice(
          "搬桌子以前先做什么？",
          ["拿走水杯", "把名单扔掉", "把新书混在一起"],
          "拿走水杯",
          "先清理桌面，避免弄倒杯子。",
        ),
        choice(
          "为什么资料箱需要说明内容？",
          ["避免别人误以为不要了", "证明它比新书贵", "说明所有同学已经读完"],
          "避免别人误以为不要了",
          "箱子仍供新同学使用，需要减少误解。",
        ),
        choice(
          "哪个句子明确处置结果？",
          ["我把椅子放回原处。", "我很喜欢这把椅子。", "这把椅子是新的。"],
          "我把椅子放回原处。",
          "放回原处说明物品移动后的状态。",
        ),
        choice(
          "选择本课正确的否定位置。",
          ["我没把名单检查完。", "我把名单没检查完。", "我把没名单检查完。"],
          "我没把名单检查完。",
          "本课模式把没置于把前。",
        ),
        choice(
          "‘没把名单检查完’可以说明什么？",
          ["可能检查了一部分", "肯定一行都没看", "肯定全部检查好了"],
          "可能检查了一部分",
          "否定完成不排除部分行动已发生。",
        ),
        typing(
          "补全：请___门口的箱子收好。输入引出被处理对象的字。",
          "把",
          "把突出已知箱子以及收好的处置结果。",
        ),
      ],
      pronunciation: [
        pron("把水杯；整理", "bǎ shuǐbēi; zhěnglǐ", [
          "Cách ghi là bǎ shuǐbēi và zhěnglǐ; khi nối hai thanh ba, âm đầu thường chuyển sang đường lên. Không sửa tự động toàn bộ chữ có dấu ba trong từ điển.",
          "Citation spellings are bǎ shuǐbēi and zhěnglǐ. A third tone before another third tone usually takes a rising contour in connected speech; dictionary marks remain citation tones.",
          "本调写bǎ shuǐbēi、zhěnglǐ，三声前的三声连读通常转为上升调型，词典仍保留本调。",
        ]),
        pron("放回原处；弄倒", "fàng huí yuánchù; nòng dǎo", [
          "Đọc kết quả sát động từ, giữ huí và dǎo rõ. -ng trong fàng/nòng là âm mũi cuối, không thêm âm g tách rời.",
          "Keep the result close to its verb with clear huí and dǎo. Final -ng in fàng/nòng is a nasal ending, not an extra spoken g.",
          "结果与动词连成意义组，回、倒清楚。放和弄的ng是鼻音韵尾，不另加一个g音。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Soạn lời nhắn sắp xếp bốn vật đã biết, nêu vị trí/kết quả và một điều cần tránh.",
            "Write a note organizing four identified items, giving locations/results and one precaution.",
            "写整理信息，安排四个已知物品，说明位置结果及一项注意事项。",
          ],
          "请把昨天借回来的书放到左边，把新书放到右边。王同学的三本书暂时留在袋子里，把名字写清楚。搬桌子以前把水杯拿走，不要把杯子弄倒。最后把名单检查一遍，保持入口畅通。",
          [
            "Có phân loại, chủ sở hữu và thứ tự tránh rủi ro cụ thể.",
            "Include classification, ownership and a concrete precaution sequence.",
            "有分类、所属和具体预防步骤。",
          ],
          [
            "Ít nhất ba câu 把 có động từ và kết quả/vị trí phù hợp.",
            "Use at least three 把 clauses with suitable actions and results/locations.",
            "至少三个把字句，动作与结果位置合适。",
          ],
        ),
        task(
          "speaking",
          [
            "Hướng dẫn bạn chuyển bàn và giải thích vì sao phải ghi nhãn thùng tài liệu.",
            "Guide a partner moving a table and explain why a materials box needs a label.",
            "指导同伴搬桌子，并解释资料箱为什么需要标注。",
          ],
          "这张桌子挡住入口了，我们先把杯子拿走，再把桌子搬到窗边。你把椅子放回原处，我检查名单。资料箱还要给新同学看，可以暂时放在架子下面，不过要把内容写清楚，免得别人误以为不要了。",
          [
            "Hướng dẫn có trình tự và lý do, phân công rõ.",
            "Give sequenced instructions with a reason and clear roles.",
            "指示有顺序与理由，分工明确。",
          ],
          [
            "Đặt 要/可以/不要 trước 把 và mô tả đích đến chính xác.",
            "Place 要/可以/不要 before 把 and specify destinations accurately.",
            "要可以不要在把前，目的位置准确。",
          ],
        ),
      ],
      review: [
        [
          "Biến câu 我放书 thành chỉ dẫn có vật đã biết và vị trí bằng 把.",
          "Expand 我放书 into an instruction with an identified object and location using 把.",
          "把我放书扩展成明确对象和位置的把字句。",
        ],
        [
          "Che mẫu rồi giải thích vì sao 没检查完 không chứng minh ‘không kiểm tra’.",
          "Hide the model and explain why 没检查完 does not prove no checking occurred.",
          "遮住范例，解释没检查完为何不等于完全没检查。",
        ],
      ],
    },
    {
      title: [
        "Điều gì đã xảy ra với tài liệu?",
        "What happened to the document?",
        "文件发生了什么",
      ],
      text: "安打开小组共享文件时，发现报告的一页不见了。安：这一页被删掉了，谁知道怎么回事？林：先别着急，也不要马上说是谁的责任。我上午下载的时候还有这一页。王：我刚才修改格式，可能不小心删了，但是我没有保存最后一版。林：我们先看版本记录。记录显示，十点十五分有一次修改，原文仍然保存在上一版里。安：找到了，我把那一页恢复了。王：对不起，以后我先留副本再改。老师看到报告后说：例子被你们解释得很清楚，不过图片下的日期还需要核对。林：这次不是全部内容丢了，文件名也没有改变。我们可以规定，每次大修改以前先保存一份带日期的副本。安：好，谁改哪一部分也写在记录里。三个人确认恢复后的文字与原稿一致，然后继续修改，不再根据猜测互相指责。",
      translation: [
        "An mở tài liệu nhóm, thấy thiếu một trang và nói trang đã bị xóa. Lâm yêu cầu bình tĩnh, không vội quy trách nhiệm; sáng tải vẫn còn. Vương nghi mình vô tình xóa khi chỉnh định dạng nhưng chưa lưu bản cuối. Nhật ký cho thấy sửa lúc 10:15 và bản trước còn nội dung. An khôi phục trang, Vương xin lỗi và sẽ giữ bản sao. Cô khen ví dụ được giải thích rõ nhưng cần kiểm tra ngày dưới ảnh. Nhóm thống nhất sao có ngày trước sửa lớn, ghi ai sửa gì và đối chiếu bản gốc thay vì trách theo phỏng đoán.",
        "An finds a missing page in the shared report. Lin asks everyone to avoid rushing to blame: it was present in the morning download. Wang may have accidentally deleted it while formatting, but the version history is checked first. A 10:15 edit is recorded and the previous version retains the page, which An restores. Wang apologizes. The teacher praises the clear explanation of examples while requesting a date check. The group agrees on dated backups and editing records and verifies the restored text against the original instead of assigning blame from guesses.",
        "共享文件缺页，安先报告受影响的对象，林月要求核查而不急于归责。上一版本保留原文，安恢复了页面。老师既肯定例子说明，也提出日期核对要求。小组建立带日期副本和修改记录，并根据证据处理问题，避免猜测指责。",
      ],
      objectives: [
        [
          "Dùng 被 tập trung vào đối tượng chịu tác động, có hoặc không nêu tác nhân.",
          "Use 被 to focus on the affected object, with or without an agent.",
          "用被突出受影响对象，可说明或省略施事。",
        ],
        [
          "Tách sự kiện, khả năng và trách nhiệm khi xử lý sự cố.",
          "Separate facts, possibilities and responsibility when resolving an incident.",
          "处理问题时区分事实、可能性与责任。",
        ],
      ],
      points: [
        point(
          ["Mẫu 被 nhập môn", "An introductory 被 pattern", "被字句入门"],
          [
            "Đối tượng + 被 + (tác nhân) + động từ + kết quả/thành phần thêm: 这一页被删掉了; 例子被你们解释得很清楚. Tác nhân có thể bỏ nếu chưa biết hoặc không cần nêu. 被 không chỉ dành cho kết quả xấu: câu khen giải thích rõ cũng dùng được. Không coi 被 là bản dịch cho mọi dạng bị động tiếng Việt/Anh.",
            "Affected object + 被 + optional agent + verb plus result/detail: 这一页被删掉了, 例子被你们解释得很清楚. Omit an unknown or irrelevant agent. 被 is not limited to adverse outcomes, as the praise example shows; it is not a mechanical translation of every passive in another language.",
            "受影响对象加被、可选施事及含结果细节的动词短语。施事未知或不重要时可省略。被并非只表示坏事，如例子被解释得清楚；也不是其他语言所有被动表达的机械对应。",
          ],
          [
            [
              "这一页被删掉了。",
              "Zhè yī yè bèi shān diào le.",
              "Trang này đã bị xóa.",
              "This page was deleted.",
              "突出页面的变化，暂不说明是谁。",
            ],
            [
              "例子被你们解释得很清楚。",
              "Lìzi bèi nǐmen jiěshì de hěn qīngchu.",
              "Ví dụ đã được các bạn giải thích rất rõ.",
              "The examples were explained very clearly by you.",
              "结果正面，施事你们明确。",
            ],
          ],
        ),
        point(
          [
            "Từ bằng chứng đến hành động",
            "From evidence to action",
            "从证据到处理",
          ],
          [
            "发现… báo điều mình nhận thấy; 可能 nêu giả thuyết; 记录显示… dẫn nguồn cho sự kiện. 一页被删掉 chưa tự chứng minh ai xóa hoặc ý định xóa. Tránh thêm trách nhiệm không có bằng chứng. 被 không cần tác nhân khi trọng tâm là khôi phục kết quả.",
            "发现 reports an observation, 可能 a hypothesis, and 记录显示 attributes a fact to a record. A deleted page alone does not establish who deleted it or intent. Avoid unsupported responsibility claims. An agentless 被 clause is useful when recovery is the focus.",
            "发现报告观察，可能说明假设，记录显示指出事实来源。一页被删掉不能单独证明删除者或意图。缺乏证据时不要加上责任判断；关注恢复时可不说施事。",
          ],
          [
            [
              "可能是不小心删掉的。",
              "Kěnéng shì bù xiǎoxīn shān diào de.",
              "Có thể đã vô tình xóa.",
              "It may have been deleted accidentally.",
              "可能保留不确定性。",
            ],
            [
              "记录显示十点有一次修改。",
              "Jìlù xiǎnshì shí diǎn yǒu yī cì xiūgǎi.",
              "Nhật ký cho thấy có sửa lúc mười giờ.",
              "The record shows an edit at ten.",
              "说明判断来自记录。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "共享|gòngxiǎng|dùng chung|share|多人共同使用;文件|wénjiàn|tài liệu tệp|document file|保存信息的材料;删掉|shān diào|xóa đi|delete|去掉内容;责任|zérèn|trách nhiệm|responsibility|应承担的义务或后果;格式|géshì|định dạng|format|内容呈现的形式;不小心|bù xiǎoxīn|vô ý|accidentally|没有留意而造成;版本|bǎnběn|phiên bản|version|某次状态的内容;记录|jìlù|ghi chép nhật ký|record|保留发生情况;恢复|huīfù|khôi phục|restore|回到原有状态;解释|jiěshì|giải thích|explain|说明意思原因;规定|guīdìng|quy định|set a rule|明确安排或要求;原稿|yuángǎo|bản gốc|original draft|最初的稿件;一致|yīzhì|nhất quán|consistent|彼此相同;指责|zhǐzé|trách móc|blame|批评他人的过错",
      ),
      questions: [
        choice(
          "他们从哪里恢复页面？",
          ["上一版", "全新空文件", "老师的口头记忆"],
          "上一版",
          "版本记录显示上一版仍有原文。",
        ),
        choice(
          "老师对报告提出什么具体修改？",
          ["核对图片下的日期", "删除全部例子", "改变所有文件名"],
          "核对图片下的日期",
          "老师肯定例子解释，同时要求核对日期。",
        ),
        choice(
          "什么做法最符合三人的新约定？",
          ["大修改前留带日期副本", "只靠记忆互相指责", "删除全部历史记录"],
          "大修改前留带日期副本",
          "副本和修改记录帮助恢复与核查。",
        ),
        choice(
          "不知道谁删了页面，怎样报告比较准确？",
          ["这一页被删掉了。", "王故意删掉全部报告。", "老师肯定没有看报告。"],
          "这一页被删掉了。",
          "报告已知变化，不擅自补上施事与意图。",
        ),
        choice(
          "被字句一定表示坏结果吗？",
          [
            "不一定，也可说解释得清楚",
            "一定，不能有正面结果",
            "没有动词也总能使用",
          ],
          "不一定，也可说解释得清楚",
          "课文的正面评价也是被字句。",
        ),
        choice(
          "表达尚未确认的原因，哪个词合适？",
          ["可能", "肯定", "已经证明"],
          "可能",
          "可能保留不确定性，不夸大证据。",
        ),
        typing(
          "补全：这一页___删掉了。只输入引出受影响对象关系的字。",
          "被",
          "被使这一页成为句子关注的受影响对象。",
        ),
      ],
      pronunciation: [
        pron("被删掉了", "bèi shān diào le", [
          "Giữ bèi thanh xuống rõ để phân biệt với bǎ đã học; le nhẹ, không cần nhấn mạnh mọi âm trong chuỗi kết quả.",
          "Keep falling bèi clear and distinct from previously learned bǎ. Final le is light; the result phrase need not have equal stress on each syllable.",
          "被的四声与把的三声区分清楚，句末了轻读，不必每音等重。",
        ]),
        pron("解释；一致", "jiěshì; yīzhì", [
          "jiě và shì thuộc hai nhóm âm đầu khác nhau; nghe và đọc theo từng âm trước khi nối. 一致 ghi bản điệu yīzhì; trong lời nói nối trước thanh bốn thường nghe yízhì, cần phân biệt bản điệu với biến điệu.",
          "jiě and shì use different initial groups; practise separately before connecting. 一致 has citation spelling yīzhì; connected speech before fourth-tone zhì commonly gives yízhì. Distinguish citation spelling from tone sandhi.",
          "解释两音声母不同，先分读再连读。一致标本调yīzhì，连读在四声前一通常读yí，区分本调标注与变调。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết biên bản sự cố: điều phát hiện, bằng chứng, khôi phục và quy tắc phòng ngừa; không gán ý định chưa chứng minh.",
            "Write an incident note with observation, evidence, recovery and prevention without unsupported intent claims.",
            "写事件记录，包含发现、证据、恢复和预防，不断言未证实的意图。",
          ],
          "上午打开共享文件时，我发现一页被删掉了。版本记录显示十点十五分有一次修改，上一版仍保留原文。我们已经恢复页面并核对文字。谁误删还需要确认，不能根据猜测指责。以后大修改前先保存带日期的副本，并记录修改部分。",
          [
            "Bốn phần đầy đủ, sự kiện khác giả thuyết và trách nhiệm.",
            "Include all four parts and distinguish facts from hypotheses and responsibility.",
            "四部分完整，事实与假设责任分开。",
          ],
          [
            "Dùng một 被 đúng trọng tâm và nguồn 记录显示/可能 thích hợp.",
            "Use a focused 被 clause and suitable 记录显示/可能 attribution.",
            "被字句焦点合适，来源与可能性表达准确。",
          ],
        ),
        task(
          "speaking",
          [
            "Trao đổi bình tĩnh với nhóm về trang thiếu, cách kiểm tra và phục hồi.",
            "Discuss a missing page calmly with the group, proposing checks and recovery.",
            "冷静向小组说明缺页，提出核查和恢复步骤。",
          ],
          "这一页被删掉了，但是现在还不能确定是谁做的。我们先看版本记录，可能只是修改格式时不小心删掉。上一版还有原文，可以先恢复，再核对日期。以后每次大修改前留一份副本，你们觉得这样可以吗？",
          [
            "Giải pháp thực tế, tránh quy lỗi vội và có câu hỏi cùng quyết định.",
            "Offer practical recovery, avoid rushed blame and invite a shared decision.",
            "处理可行，不急于归责，并询问共同决定。",
          ],
          [
            "Phân biệt 可以 thực hiện với 可能 giải thích chưa chắc chắn.",
            "Distinguish feasible 可以 action from uncertain 可能 explanation.",
            "区分可以表示可行行动与可能表示不确定解释。",
          ],
        ),
      ],
      review: [
        [
          "Viết lại câu bị động có tác nhân rồi bỏ tác nhân, xem trọng tâm thay đổi thế nào.",
          "Add and remove an agent in a 被 clause and explain the focus change.",
          "增删被字句施事，解释焦点变化。",
        ],
        [
          "Đánh dấu ba loại: đã thấy, có nguồn ghi, chỉ phỏng đoán.",
          "Mark observations, recorded facts and hypotheses in three categories.",
          "标出观察、记录事实与假设三类信息。",
        ],
      ],
    },
    {
      title: [
        "Giải thích lựa chọn và thừa nhận mặt hạn chế",
        "Explain a choice and acknowledge trade-offs",
        "说明选择并承认局限",
      ],
      text: "学校想把晚上的讨论课换到新的教室，老师请同学们提出意见。林：我支持换教室，因为现在的房间离车站太远，所以下课以后回家不方便。安：新教室虽然离车站近，但是附近有商店，晚上可能比较吵。王：我上星期去过一次，门关着的时候不太吵，不过房间比现在小。林：小一点也许没关系，我们只有十二个人。安：不能只看人数，还要留出走动的地方。老师：你们说得有道理，我们需要先看实际情况。林：可以先试一周，问问同学的意见，再决定是不是长期使用。王：我建议记录下课后的等车时间，也问大家能不能听清楚。安：对，如果交通方便但听课困难，换房间就没有达到目的。老师：那我们先把要比较的项目写下来，星期一到新教室检查。讨论结束时，大家同意先收集信息，没有把一次访问当成全部证据。",
      translation: [
        "Trường cân nhắc chuyển lớp thảo luận tối. Lâm ủng hộ vì phòng hiện tại xa trạm, về nhà bất tiện. An nêu phòng mới gần trạm nhưng cạnh cửa hàng, có thể ồn. Vương đã đến một lần: đóng cửa không quá ồn nhưng nhỏ hơn. Lâm nghĩ nhóm mười hai người vẫn ổn; An nhắc cần lối đi. Cô đề nghị xem thực tế, thử một tuần, hỏi ý kiến, ghi thời gian đợi xe và nghe rõ bài hay không. Họ lập tiêu chí kiểm tra thứ hai, không xem một lần ghé là đủ bằng chứng.",
        "The school considers moving an evening discussion class. Lin supports the move because the current room is far from transport. An notes the new room is closer but nearby shops may be noisy. Wang's single visit found limited noise with the door closed and a smaller room. Twelve participants still need walking space. They propose a one-week trial, gathering opinions, waiting times and audibility, and inspect the room on Monday. One visit is treated as partial evidence rather than a conclusive basis for a permanent decision.",
        "同学比较新旧教室的交通、噪声和空间。支持者给出原因，其他人承认便利同时提出局限。大家提出试用、记录和反馈方案，避免只看人数或把一次访问当全部证据。最终先列比较项目，实地检查后再判断长期使用。",
      ],
      objectives: [
        [
          "Nối nguyên nhân-kết quả và nhượng bộ với hai vế có quan hệ thật.",
          "Connect genuine cause-result and concession relationships.",
          "连接真实的因果与让步关系。",
        ],
        [
          "Đưa lý do, hạn chế và thông tin cần kiểm tra cho một đề xuất.",
          "Give a reason, limitation and needed evidence for a proposal.",
          "为建议提出理由、局限及需要核查的信息。",
        ],
      ],
      points: [
        point(
          ["因为…所以…", "Cause and consequence", "因为所以"],
          [
            "因为 đánh dấu lý do, 所以 dẫn kết quả: 因为离车站远，所以回家不方便. Tiếng Trung có thể dùng cả hai trong một câu, hoặc lược một từ nối khi quan hệ đã rõ. Quan hệ phải hợp ý nghĩa; gần trạm không tự chứng minh phòng yên tĩnh. Phân biệt sự kiện đã biết và lý do suy đoán.",
            "因为 marks a reason and 所以 the consequence. Chinese can use both or omit one when the relationship is clear. A logical link must hold: closeness to transport does not prove quietness. Separate known facts from proposed causal explanations.",
            "因为标原因，所以引结果，汉语可以两者都用，关系明确时也可省去一个。因果要符合意义，离车站近不能证明房间安静；应区分已知事实与推测原因。",
          ],
          [
            [
              "因为车站远，所以回家不方便。",
              "Yīnwèi chēzhàn yuǎn, suǒyǐ huí jiā bù fāngbiàn.",
              "Vì trạm xa nên về nhà bất tiện.",
              "Because the stop is far away, getting home is inconvenient.",
              "原因解释交通不便。",
            ],
            [
              "我们需要检查，所以先去看看。",
              "Wǒmen xūyào jiǎnchá, suǒyǐ xiān qù kànkan.",
              "Cần kiểm tra nên chúng tôi đi xem trước.",
              "We need to check, so we will visit first.",
              "结果是后续行动。",
            ],
          ],
        ),
        point(
          [
            "虽然…但是… và 也许",
            "Concession and uncertainty",
            "虽然但是与也许",
          ],
          [
            "虽然 công nhận một mặt, 但是 đưa mặt hạn chế trái kỳ vọng: 虽然近，但是可能吵. Không phải phủ nhận toàn bộ lợi ích; hai vế có thể cùng đúng. 也许/可能 giảm mức chắc chắn khi chưa đủ dữ liệu. 提出意见 và 有道理 giúp tôn trọng ý kiến nhưng không buộc đồng ý kết luận.",
            "虽然 acknowledges one aspect and 但是 introduces a contrasting limitation: close, but possibly noisy. Both claims can hold; the benefit is not erased. 也许/可能 mark uncertainty. 提出意见 and 有道理 support respectful discussion without requiring agreement with the conclusion.",
            "虽然承认一方面，但是提出违反预期的局限，两者可同时成立，不是否认所有优点。也许可能说明证据不足时的不确定。有道理可以认可理由，不等于必须接受最终结论。",
          ],
          [
            [
              "虽然近，但是可能比较吵。",
              "Suīrán jìn, dànshì kěnéng bǐjiào chǎo.",
              "Tuy gần nhưng có thể khá ồn.",
              "Although close, it may be rather noisy.",
              "承认便利，同时指出局限。",
            ],
            [
              "你的建议有道理，我们再核查。",
              "Nǐ de jiànyì yǒu dàolǐ, wǒmen zài héchá.",
              "Đề xuất của bạn có lý, chúng ta kiểm tra thêm.",
              "Your proposal makes sense; let us check further.",
              "认可理由而不提前下最终结论。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "讨论课|tǎolùnkè|lớp thảo luận|discussion class|交流讨论为主的课;支持|zhīchí|ủng hộ|support|认可并帮助;意见|yìjiàn|ý kiến|opinion|对事情的看法;附近|fùjìn|gần đó|nearby|周围不远处;虽然|suīrán|tuy|although|引出让步前提;但是|dànshì|nhưng|but|引出转折;也许|yěxǔ|có lẽ|perhaps|表示不确定;实际|shíjì|thực tế|actual|真实存在的情况;长期|chángqī|lâu dài|long-term|较长时间;项目|xiàngmù|hạng mục|item project|列出的事项;证据|zhèngjù|bằng chứng|evidence|支持判断的信息;收集|shōují|thu thập|collect|汇聚资料;目的|mùdì|mục đích|purpose|希望达到的目标;局限|júxiàn|hạn chế|limitation|适用范围的限制",
      ),
      questions: [
        choice(
          "林支持换教室的主要理由是什么？",
          ["回家交通更方便", "新教室肯定更大", "所有商店都不开门"],
          "回家交通更方便",
          "林关注车站距离和下课回家。",
        ),
        choice(
          "王的一次访问能证明什么？",
          ["那次关门时不太吵", "以后每天一定安静", "所有同学都喜欢那里"],
          "那次关门时不太吵",
          "一次有限观察不能代表所有时间或所有人的评价。",
        ),
        choice(
          "他们最终决定什么？",
          ["先列项目并检查", "立刻永久换房间", "取消所有讨论课"],
          "先列项目并检查",
          "最终先收集和比较信息，没有直接永久决定。",
        ),
        choice(
          "选择课文支持的因果关系。",
          [
            "因为车站远，所以回家不方便。",
            "因为房间小，所以一定不能学习。",
            "因为商店多，所以车站一定远。",
          ],
          "因为车站远，所以回家不方便。",
          "距离与交通便利之间有课文支持的关系。",
        ),
        choice(
          "哪句同时承认优点和局限？",
          [
            "虽然近，但是可能吵。",
            "虽然近，所以一定近。",
            "因为近，但是近因为。",
          ],
          "虽然近，但是可能吵。",
          "虽然但是连接让步与转折，两种情况可同存。",
        ),
        choice(
          "证据有限时哪种说法谨慎？",
          [
            "也许可以，先试一周。",
            "一定最好，永远不用查。",
            "大家都同意，我没问过。",
          ],
          "也许可以，先试一周。",
          "保留不确定性并设计进一步核查。",
        ),
        typing(
          "补全：___新教室近，但是可能比较吵。只写让步连接词。",
          "虽然",
          "虽然引出已承认的便利，后面转折说明局限。",
        ),
      ],
      pronunciation: [
        pron("因为；虽然；所以", "yīnwèi; suīrán; suǒyǐ", [
          "Các từ nối thường không cần nhấn mỗi chữ; dừng ngắn sau vế nguyên nhân/nhượng bộ. 所以 ghi suǒyǐ, nối hai thanh ba thường nghe suóyǐ.",
          "Connectives need not have equal stress on every character. Pause briefly between clauses. 所以 has citation suǒyǐ, usually connected suóyǐ under third-tone sandhi.",
          "连接词不必逐字等重，两分句间可短停。所以本调suǒyǐ，三声连读通常为suóyǐ。",
        ]),
        pron("近；静；证据", "jìn; jìng; zhèngjù", [
          "So sánh -n trong jìn và -ng trong jìng bằng nghe đuôi âm mũi; không thêm nguyên âm sau đuôi. 证 và 据 có nhóm âm đầu khác nhau, tránh gộp thành cùng một âm.",
          "Compare final nasal -n in jìn with -ng in jìng without adding a trailing vowel. 证 and 据 belong to different initial groups; avoid collapsing them into one sound.",
          "辨别近的n与静的ng鼻韵尾，不另加元音；证和据声母组不同，不要混同。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Đề xuất nơi học với một lý do, một hạn chế và hai thông tin cần kiểm tra.",
            "Recommend a study venue with a reason, a limitation and two details needing checks.",
            "推荐学习地点，给出理由、局限及两项需核查信息。",
          ],
          "我支持先试用新教室，因为它离车站近，所以下课后回家方便。虽然房间小一点，但是十二个人也许够用。我们还要检查通道和晚上是否听得清楚。建议先试一周，记录等车时间，再问同学意见，不要只根据一次访问决定长期使用。",
          [
            "Lập luận có mục đích và bằng chứng cần bổ sung cụ thể.",
            "Make the purpose and needed evidence specific.",
            "论证有明确目标，需要补充的证据具体。",
          ],
          [
            "Dùng 因为所以 và 虽然但是 với quan hệ hợp nghĩa; giới hạn mức chắc chắn.",
            "Use logical 因为所以 and 虽然但是 links and calibrated certainty.",
            "因果让步关系合理，确定程度适当。",
          ],
        ),
        task(
          "speaking",
          [
            "Phản hồi đề xuất bạn: công nhận lợi ích, nêu khó khăn và đề nghị thử có theo dõi.",
            "Respond to a partner: acknowledge a benefit, raise a difficulty and propose a monitored trial.",
            "回应同伴建议，承认好处、提出困难并建议有记录的试用。",
          ],
          "你的建议有道理，新教室近一些，回家可能方便。不过，虽然交通好，但是如果太吵，讨论效果会受影响。我建议先试一周，记录能不能听清楚，也看看通道够不够宽。收集大家的意见以后，我们再决定，你觉得呢？",
          [
            "Tôn trọng ý kiến và đề nghị kiểm tra giúp quyết định chung.",
            "Respect the contribution and propose checks supporting a shared decision.",
            "尊重意见，核查安排有助共同决定。",
          ],
          [
            "Nối vế rõ, không đổi 可能 thành kết luận chắc chắn.",
            "Link clauses clearly without turning 可能 into certainty.",
            "分句连接清楚，不把可能说成确定结论。",
          ],
        ),
      ],
      review: [
        [
          "Tìm một ưu điểm cùng một hạn chế có thể đồng thời đúng rồi nối bằng 虽然但是.",
          "Find a benefit and limitation that can both hold and link them with 虽然但是.",
          "找出可同时成立的优点局限，用虽然但是连接。",
        ],
        [
          "Đổi câu 一定安静 thành kết luận giới hạn theo một lần quan sát.",
          "Rewrite certainly quiet as a claim limited to one observed visit.",
          "把一定安静改成受一次观察范围限制的结论。",
        ],
      ],
    },
    {
      title: [
        "Kế hoạch có điều kiện và điều kiện cần",
        "Conditional plans and necessary conditions",
        "条件计划与必要条件",
      ],
      text: "学校准备举办周末的二手书交流活动，林月负责联系场地，安负责通知参加者。林：如果星期六不下雨，我们就在院子里办；如果下雨，就搬到一楼大厅。安：大厅随时能用吗？林：不能，只有管理员确认没有别的活动，我们才可以用。安：那还没确认以前，不要把大厅写成确定地点。林：对，我今天下午问清楚。王：如果参加的人比预想多，桌子够不够？安：我们先收报名信息，星期五晚上再决定借几张桌子。林：只有通道足够宽，箱子才可以放在入口附近，不能为了方便就挡住门。管理员下午回复，大厅已经安排了其他活动。三人讨论后决定，如果下雨就推迟，不再假设有室内备用场地。安改好通知，注明最终安排会在星期五晚上公布，并请大家出发前再看一次消息。",
      translation: [
        "Nhóm chuẩn bị trao đổi sách cũ: nếu thứ bảy không mưa, làm ở sân; nếu mưa dự định vào sảnh. An hỏi sảnh có sẵn không; chỉ khi quản lý xác nhận không có hoạt động khác mới dùng được, nên chưa ghi thành địa điểm chắc chắn. Họ thu đăng ký trước khi quyết định số bàn. Chỉ khi lối đi đủ rộng mới đặt thùng gần cửa. Chiều quản lý báo sảnh đã được dùng; nhóm sửa kế hoạch mưa thì hoãn, không giả định có chỗ trong nhà. An thông báo chốt lịch tối thứ sáu và nhắc kiểm tra tin trước đi.",
        "The group plans a used-book exchange: use the courtyard if dry and initially consider the hall if rainy. The hall requires confirmation that no other event is scheduled, so An refuses to advertise it as settled. Registration will inform table numbers, and boxes may stand near the entrance only if passage remains wide enough. The caretaker later confirms another booking. They revise the plan to postpone in rain, publish the final arrangement Friday evening and ask participants to check messages before setting out.",
        "活动计划先提出雨天替代场地，再发现大厅使用有必要条件。管理员确认大厅已有安排后，小组修改备用方案为推迟，而非继续假定可用。报名数量决定桌数，入口宽度限制箱子位置；通知明确何时公布最终安排，并提醒出发前复查。",
      ],
      objectives: [
        [
          "Phân biệt 如果…就… với 只有…才… trong lập kế hoạch.",
          "Distinguish 如果…就… from 只有…才… in planning.",
          "制定计划时区分如果就与只有才。",
        ],
        [
          "Cập nhật kế hoạch khi điều kiện thực tế thay đổi.",
          "Revise a plan when actual conditions change.",
          "实际条件改变时更新计划。",
        ],
      ],
      points: [
        point(
          ["Nếu…thì…", "If…then…", "如果就"],
          [
            "如果 đưa tình huống giả định, 就 nêu hành động theo tình huống: 如果下雨，就推迟. Câu điều kiện không khẳng định chắc chắn trời sẽ mưa; chỉ chuẩn bị nhánh kế hoạch. Chủ ngữ có thể ở trước hoặc sau 如果, nhưng giữ hai vế rõ. 不…就… có thể nói lựa chọn theo điều kiện, không cần biến mọi câu thành lời bảo đảm.",
            "如果 introduces an assumed situation and 就 the planned consequence: if it rains, postpone. It does not predict certain rain; it defines a branch. Subjects may appear before or after 如果, but make the clauses clear. Conditional plans are not guarantees about external events.",
            "如果提出假设，就说明相应行动，如如果下雨就推迟。这不是断言会下雨，而是安排计划分支。主语可在如果前后，分句关系要清楚；条件计划不是对外部情况的保证。",
          ],
          [
            [
              "如果下雨，我们就推迟。",
              "Rúguǒ xià yǔ, wǒmen jiù tuīchí.",
              "Nếu mưa chúng tôi sẽ hoãn.",
              "If it rains, we will postpone.",
              "安排雨天分支，不预测必定下雨。",
            ],
            [
              "如果人数增加，就多借两张桌子。",
              "Rúguǒ rénshù zēngjiā, jiù duō jiè liǎng zhāng zhuōzi.",
              "Nếu số người tăng thì mượn thêm hai bàn.",
              "If numbers rise, borrow two more tables.",
              "行动随条件变化。",
            ],
          ],
        ),
        point(
          ["Chỉ khi…mới…", "Only if…then…", "只有才"],
          [
            "只有 A，才 B nêu A là điều kiện cần cho B: chỉ khi xác nhận sảnh trống mới được dùng. Khác 如果 A 就 B: mô tả A thì chọn B. 条件 cần chưa tự đủ mọi việc; đã xác nhận sảnh vẫn cần lối đi và chuẩn bị. 不要 viết khả năng chưa kiểm tra thành sự kiện chắc chắn.",
            "只有 A，才 B presents A as necessary for B: the hall can be used only after availability is confirmed. 如果 A 就 B instead specifies a chosen consequence of A. A necessary condition does not by itself settle every other requirement. Do not publish unchecked possibilities as confirmed facts.",
            "只有A才B说明A是B的必要条件，如只有确认空闲才可用大厅；如果A就B说明假设下的相应安排。必要条件不自动满足其他要求，场地可用仍需检查通道和准备情况，未核实不能写成确定事实。",
          ],
          [
            [
              "只有确认空闲，才可以用大厅。",
              "Zhǐyǒu quèrèn kòngxián, cái kěyǐ yòng dàtīng.",
              "Chỉ khi xác nhận trống mới dùng sảnh được.",
              "The hall may be used only after confirming availability.",
              "强调未确认时不能使用。",
            ],
            [
              "只有通道够宽，箱子才可以放在这里。",
              "Zhǐyǒu tōngdào gòu kuān, xiāngzi cái kěyǐ fàng zài zhèlǐ.",
              "Chỉ khi lối đi đủ rộng mới đặt thùng đây.",
              "Boxes may be placed here only if the passage is wide enough.",
              "宽度是允许放置的必要条件。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "二手书|èrshǒushū|sách đã dùng|used book|转让的旧书;场地|chǎngdì|địa điểm tổ chức|venue|举办活动的地方;院子|yuànzi|sân|courtyard|建筑旁的露天空间;大厅|dàtīng|sảnh|hall|较大的室内公共空间;只有|zhǐyǒu|chỉ khi|only if|引出必要条件;才|cái|mới|only then|条件满足后才发生;确认|quèrèn|xác nhận|confirm|核实并认可;预想|yùxiǎng|dự tính|anticipate|预先设想;足够|zúgòu|đủ|enough|达到需要;推迟|tuīchí|hoãn|postpone|延后时间;通知|tōngzhī|thông báo|notice inform|传达安排信息;注明|zhùmíng|ghi rõ|specify|写明有关情况;公布|gōngbù|công bố|announce|向大家公开信息;备用|bèiyòng|dự phòng|backup|预备替代使用",
      ),
      questions: [
        choice(
          "大厅最终能作为雨天场地吗？",
          ["不能，已有其他活动", "能，随时都空闲", "能，安已经租好了"],
          "不能，已有其他活动",
          "管理员确认已有安排，所以雨天改为推迟。",
        ),
        choice(
          "他们什么时候决定借几张桌子？",
          ["星期五晚上", "活动结束以后", "三个月以前"],
          "星期五晚上",
          "先收报名信息，再根据人数决定桌数。",
        ),
        choice(
          "为什么要求出发前看消息？",
          ["最终安排可能更新", "所有书名都相同", "没有人负责通知"],
          "最终安排可能更新",
          "安排取决于条件并在周五晚公布，出发前复查可避免误行。",
        ),
        choice(
          "哪句强调使用大厅的必要条件？",
          [
            "只有确认空闲，才可以用。",
            "如果下雨，就推迟。",
            "虽然大厅空着，但是今天不能用。",
          ],
          "只有确认空闲，才可以用。",
          "只有才说明缺少确认就不能使用。",
        ),
        choice(
          "‘如果下雨就推迟’能证明什么？",
          ["雨天的计划是推迟", "星期六一定下雨", "大厅肯定空闲"],
          "雨天的计划是推迟",
          "条件句定义安排，不保证假设真的发生。",
        ),
        choice(
          "发现大厅已有活动以后，应怎样修改通知？",
          ["说明雨天推迟", "仍写雨天一定进大厅", "隐藏所有时间"],
          "说明雨天推迟",
          "应根据已确认条件调整实际方案。",
        ),
        typing(
          "补全：只有管理员确认，___可以用大厅。只输入一个字。",
          "才",
          "只有与才构成必要条件表达。",
        ),
      ],
      pronunciation: [
        pron("如果；只有", "rúguǒ; zhǐyǒu", [
          "如果 kết thúc thanh ba, thường thấp trước vế tiếp theo chứ không cần cố uốn đầy đường lên. 只有 ghi zhǐyǒu, nối thường nghe zhíyǒu; giữ bản điệu trong Pinyin.",
          "Final third tone in 如果 may remain low before the next phrase rather than making a full dip-rise. 只有 has citation zhǐyǒu and typically connected zhíyǒu.",
          "如果末三声在连读中常低读，不必刻意完整升起。只有本调zhǐyǒu，连读通常为zhíyǒu。",
        ]),
        pron("推迟；通知", "tuīchí; tōngzhī", [
          "ch trong chí có hơi bật rõ hơn zh trong zhī; luyện so sánh hơi và nghe mẫu, không đưa lưỡi theo một quy tắc ‘luôn phải cuộn’ cứng nhắc.",
          "ch has stronger aspiration than zh. Compare airflow and the model rather than forcing a rigid always-curled tongue rule.",
          "ch比zh送气强，结合气流和范音比较，不按舌头必须始终卷起的僵化规则练习。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết thông báo có kế hoạch trời khô, mưa, điều kiện cần, giờ cập nhật và nhắc kiểm tra trước đi.",
            "Write a notice with dry/rain plans, a necessary condition, update time and a pre-departure check.",
            "写通知，包含晴雨方案、必要条件、更新时间及出发前核查提醒。",
          ],
          "星期六如果不下雨，我们就在院子里交换二手书；如果下雨，活动推迟。只有通道足够宽，箱子才可以放在入口附近。最终时间和场地星期五晚上公布，请大家出发前再看消息。有变化时我们会及时说明，不把未确认的场地写成确定安排。",
          [
            "Nhánh kế hoạch và thời điểm cập nhật thực hiện được, không tự thêm chỗ chưa xác nhận.",
            "Give workable branches and an update time without inventing an unconfirmed venue.",
            "方案分支与更新时间可行，不编造未确认场地。",
          ],
          [
            "Phân biệt điều kiện 如果就 và điều kiện cần 只有才.",
            "Distinguish conditional 如果就 from necessary-condition 只有才.",
            "区分如果就与只有才。",
          ],
        ),
        task(
          "speaking",
          [
            "Báo bạn thay đổi kế hoạch vì sảnh đã bận và giải thích bước tiếp theo.",
            "Brief a partner on the occupied hall and the revised next steps.",
            "向同伴说明大厅已被安排后的计划变化与下一步。",
          ],
          "管理员已经确认，大厅有别的活动，雨天不能用。所以如果星期六下雨，我们就推迟。只有地点确认以后，才发最终通知。我们先收报名信息，星期五晚上公布安排，也请参加者出发前看一次消息，避免按旧计划来。",
          [
            "Có nguồn xác nhận, thay đổi hợp lý và thông báo người bị ảnh hưởng.",
            "State the confirmation source, a sensible revision and notice for affected people.",
            "有确认来源、合理调整和对参加者的提醒。",
          ],
          [
            "Dùng kết quả 已经 với điều kiện tương lai tách biệt.",
            "Keep completed 已经 facts distinct from future conditions.",
            "区分已经确认事实与未来条件。",
          ],
        ),
      ],
      review: [
        [
          "Vẽ hai nhánh mưa/không mưa, đánh dấu thông tin còn cần xác nhận.",
          "Draw rainy/dry branches and mark what still requires confirmation.",
          "画晴雨两分支，标出尚需确认的信息。",
        ],
        [
          "Giải thích vì sao ‘chỉ khi’ không đồng nghĩa ‘nếu’ trong yêu cầu sử dụng sảnh.",
          "Explain why only if differs from if in hall-use requirements.",
          "说明大厅使用要求中只有与如果的差别。",
        ],
      ],
    },
    {
      title: [
        "Mời, hỏi nhu cầu và từ chối lịch sự",
        "Invitations, preferences and polite refusals",
        "邀请、询问需要与礼貌拒绝",
      ],
      text: "林月邀请安和王周末到家里吃饭。林：星期日晚上有空吗？我想请你们尝尝我家常做的菜。安：谢谢邀请。我可以来，不过我不吃牛肉，提前告诉你方便准备。林：谢谢你说清楚，我会准备别的菜。王：我那天要陪家人，恐怕不能来。能不能下次再参加？林：当然可以，不用不好意思。安：需要我带点什么吗？林：如果方便，带一点水果就好，不带也没关系。王：去别人家一定要带礼物吗？林：不同家庭习惯不一样，可以先问主人，不必把一种做法当成所有人的规则。安：我们说话时该叫你的父母什么？林：第一次可以礼貌地问怎么称呼，他们可能请你直接叫名字。到了星期日，安先确认地址和时间，见面后感谢邀请。饭桌上，他不懂一道菜的名字，就请主人解释，没有因为担心失礼而假装听懂。",
      translation: [
        "Lâm mời An và Vương ăn tối chủ nhật, thử món nhà hay nấu. An nhận lời nhưng báo không ăn thịt bò để dễ chuẩn bị; Lâm sẽ làm món khác. Vương phải ở cùng gia đình nên xin hẹn lần sau và được đáp không cần ngại. An hỏi mang gì; trái cây nếu tiện, không mang cũng được. Lâm giải thích thói quen quà tùy gia đình, nên hỏi chủ thay vì coi một cách là quy tắc chung. Cách xưng hô cũng hỏi lịch sự. An xác nhận địa chỉ, thời gian, cảm ơn và hỏi món chưa hiểu thay vì giả vờ biết.",
        "Lin invites An and Wang to dinner on Sunday to try dishes her family often cooks. An accepts and mentions not eating beef so alternatives can be prepared. Wang declines because of family commitments and asks to join next time. Fruit is welcome if convenient but not required. Lin explains that gift customs vary across households; ask the host rather than treating one practice as universal. Forms of address can also be clarified politely. An confirms the address and time, thanks the hosts and asks about an unfamiliar dish instead of pretending to understand.",
        "邀请交流包括接受、饮食需要、婉拒和询问准备。林月尊重不同安排，并说明家庭习惯不是统一规则。安提前确认地址时间，主动询问称呼和菜名，避免为了显得礼貌而假装理解。文化交流以具体家庭和个人意见为准，不给所有人贴同一标签。",
      ],
      objectives: [
        [
          "Nhận lời, từ chối và hỏi nhu cầu mà vẫn rõ ý.",
          "Accept, decline and ask about needs while remaining clear.",
          "清楚而礼貌地接受、拒绝并询问需要。",
        ],
        [
          "Hỏi tập quán cụ thể thay vì khẳng định mọi gia đình giống nhau.",
          "Ask about specific practices without assuming all households are alike.",
          "询问具体习惯，不假设所有家庭相同。",
        ],
      ],
      points: [
        point(
          ["Lời mời và từ chối", "Inviting and declining", "邀请与婉拒"],
          [
            "想请你… đưa lời mời; 有空吗 hỏi lịch. 谢谢邀请，不过… nhận thiện chí trước khi nêu giới hạn. 恐怕 ở đây làm lời báo ‘e là’ mềm hơn, không có nghĩa chẩn đoán lo sợ. Từ chối lịch sự vẫn phải đủ rõ để chủ nhà biết có chuẩn bị phần ăn hay không.",
            "想请你… offers an invitation; 有空吗 checks availability. 谢谢邀请，不过… acknowledges goodwill before a limitation. 恐怕 here softens an unfortunately/probably message rather than describing a fear diagnosis. A polite refusal must remain clear enough for the host to plan.",
            "想请你引出邀请，有空吗询问安排。谢谢邀请不过先表达感谢再说限制。恐怕在这里委婉说明遗憾的情况，不是诊断恐惧；礼貌拒绝仍需清楚，让主人知道是否准备。",
          ],
          [
            [
              "谢谢邀请，不过我那天有安排。",
              "Xièxie yāoqǐng, bùguò wǒ nà tiān yǒu ānpái.",
              "Cảm ơn lời mời, nhưng hôm đó tôi có lịch.",
              "Thank you for inviting me, but I have plans that day.",
              "感谢并清楚说明不能参加。",
            ],
            [
              "我想请你来吃饭，你有空吗？",
              "Wǒ xiǎng qǐng nǐ lái chī fàn, nǐ yǒu kòng ma?",
              "Tôi muốn mời bạn ăn, bạn có rảnh không?",
              "I would like to invite you to dinner; are you free?",
              "先邀请，再确认时间条件。",
            ],
          ],
        ),
        point(
          ["Hỏi thay vì đoán", "Ask rather than assume", "询问而非假定"],
          [
            "需要…吗/怎么称呼 giúp hỏi nhu cầu và cách xưng hô. Trong 带点什么吗, 什么 chỉ một vật chưa xác định, khác câu hỏi thông tin 你带什么？ nên có thể dùng 吗. 不必 + động từ nói không cần thiết, khác 不可以 cấm. 不同…不一样 giải thích tính đa dạng; 可能 nói lựa chọn chưa chắc. ‘Có thể hỏi chủ’ là chiến lược, không phải quy tắc bắt người nào cũng trả lời cùng cách.",
            "需要…吗 and 怎么称呼 ask about needs and address. In 带点什么吗, 什么 means an unspecified something, unlike the information question 你带什么？, so 吗 is possible. 不必 means unnecessary, unlike prohibitive 不可以. 不同…不一样 expresses diversity; 可能 marks an unsettled choice. Asking the host is a strategy, not a rule requiring everyone to give the same answer.",
            "需要吗、怎么称呼用于询问需要与称呼。带点什么吗中的什么泛指某物，不同于你带什么的疑问用法，因此可以带吗。不必表示没有必要，不同于不可以的禁止。不同不一样说明差异，可能保留选择不确定；问主人是交流策略，不要求人人回答相同。",
          ],
          [
            [
              "需要我带点什么吗？",
              "Xūyào wǒ dài diǎn shénme ma?",
              "Có cần tôi mang gì không?",
              "Would you like me to bring anything?",
              "询问是否有需要及内容。",
            ],
            [
              "请问，怎么称呼您？",
              "Qǐngwèn, zěnme chēnghu nín?",
              "Xin hỏi, tôi nên xưng hô với bác thế nào?",
              "May I ask how to address you?",
              "让对方说明自己希望的称呼。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "邀请|yāoqǐng|mời|invite|请别人参加;家常菜|jiāchángcài|món thường nấu ở nhà|home-style dishes|家庭常做的菜;牛肉|niúròu|thịt bò|beef|牛的肉;提前|tíqián|trước|in advance|早于相关时间;恐怕|kǒngpà|e là|unfortunately probably|委婉表达不利判断;参加|cānjiā|tham gia|participate|加入活动;不好意思|bù hǎoyìsi|ngại|feel embarrassed|感到难为情;水果|shuǐguǒ|trái cây|fruit|可食用果实;礼物|lǐwù|quà|gift|表达心意的物品;习惯|xíguàn|thói quen|habit custom|经常采用的做法;主人|zhǔrén|chủ nhà|host|接待客人的人;称呼|chēnghu|xưng hô|address|对人的叫法;假装|jiǎzhuāng|giả vờ|pretend|表现成实际不是的样子;失礼|shīlǐ|thiếu lễ phép|be impolite|未尽礼貌",
      ),
      questions: [
        choice(
          "安提前说明什么？",
          ["不吃牛肉", "一定不能来", "只吃主人没准备的菜"],
          "不吃牛肉",
          "这是具体饮食需要，便于主人准备。",
        ),
        choice(
          "王为什么不能来？",
          ["要陪家人", "讨厌所有菜", "不认识安"],
          "要陪家人",
          "王清楚说明已有家庭安排并请求下次参加。",
        ),
        choice(
          "林怎样看待去别人家带礼物？",
          [
            "不同家庭不同，可以先问",
            "所有家庭必须同一种礼物",
            "谁都绝不能带水果",
          ],
          "不同家庭不同，可以先问",
          "课文避免将一种习惯当普遍规则。",
        ),
        choice(
          "哪句是清楚而礼貌的拒绝？",
          [
            "谢谢邀请，不过那天我有安排。",
            "谢谢邀请，我会准时来。",
            "现在还不能确定，晚些告诉你。",
          ],
          "谢谢邀请，不过那天我有安排。",
          "感谢并说明不能参加的条件，便于准备。",
        ),
        choice(
          "‘不必带礼物’和‘不可以带礼物’有什么不同？",
          ["前者不必要，后者禁止", "两者完全相同", "前者说过去，后者说未来"],
          "前者不必要，后者禁止",
          "需要与许可是不同意义，不是时态区别。",
        ),
        choice(
          "第一次不清楚称呼时，更合适怎样做？",
          ["礼貌询问对方", "给所有人固定称呼且不问", "假装已经知道所有习惯"],
          "礼貌询问对方",
          "尊重个人选择，避免文化概括与猜测。",
        ),
        typing(
          "补全：谢谢___，不过我那天有安排。输入表示别人请你参加的词。",
          "邀请",
          "谢谢邀请回应善意，后面可以礼貌说明限制。",
        ),
      ],
      pronunciation: [
        pron("有空；空杯子", "yǒu kòng; kōng bēizi", [
          "空 trong 有空 ‘rảnh’ đọc kòng, còn 空杯子 ‘cốc rỗng’ đọc kōng. Cùng chữ có thể đổi âm và nghĩa theo cụm; nghe rồi kiểm tra ngữ cảnh.",
          "空 is kòng for available time but kōng for an empty cup. A character can change pronunciation and meaning by context; check the phrase.",
          "有空表示时间空闲，读kòng；空杯子表示里面没有东西，读kōng，要按语境选读音。",
        ]),
        pron("不好意思；怎么称呼", "bù hǎoyìsi; zěnme chēnghu", [
          "意思 và 称呼 thường có âm thứ hai nhẹ trong các cụm này. Đặt trọng âm vào ý cần nói rõ, không hạ giọng đến mức mất lời từ chối.",
          "意思 and 称呼 commonly have light second syllables here. Keep the refusal audible; politeness does not require disappearing volume.",
          "意思和称呼在这里第二音通常轻读，关键意思仍应清楚，礼貌不等于音量小到听不见。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết lời đáp mời: nhận hoặc từ chối rõ, giải thích giới hạn cụ thể và hỏi một nhu cầu chuẩn bị.",
            "Reply to an invitation clearly, explain a specific constraint and ask about preparation.",
            "明确回应邀请，说明具体限制并询问一项准备需要。",
          ],
          "谢谢你邀请我星期日来吃饭，我有空，可以参加。不过我不吃牛肉，提前告诉你，方便准备别的菜。需要我带一点水果吗？如果不方便也没关系。请再告诉我地址和时间，我出发前确认一下，也想问问怎么称呼你的家人。",
          [
            "Lời đáp rõ, nhu cầu và câu hỏi không áp đặt chủ nhà.",
            "Give a clear response, state needs and ask without imposing on the host.",
            "回应明确，需要与询问不强加给主人。",
          ],
          [
            "Dùng 不过/需要/请问 đúng chức năng và tránh tuyên bố tập quán chung.",
            "Use 不过/需要/请问 purposefully and avoid universal custom claims.",
            "不过需要请问功能合适，不断言统一习惯。",
          ],
        ),
        task(
          "speaking",
          [
            "Từ chối lời mời do lịch gia đình, đề nghị lần khác và cảm ơn.",
            "Decline due to family plans, suggest another occasion and express thanks.",
            "因家庭安排婉拒，提出下次参加并道谢。",
          ],
          "谢谢邀请，我很想参加，不过星期日要陪家人，恐怕这次不能来。能不能下次再参加？你们需要帮忙的时候可以告诉我。每个家庭的安排不一样，我先把自己的时间说清楚，免得你多准备。谢谢你理解。",
          [
            "Không mập mờ việc có đến, giữ thiện chí và phương án khác.",
            "Make attendance unambiguous while preserving goodwill and an alternative.",
            "是否参加明确，保留善意与替代机会。",
          ],
          [
            "Dùng 恐怕 làm mềm lời nhưng giữ 不 能 来 rõ nghĩa.",
            "Use 恐怕 to soften the message while making 不能来 clear.",
            "恐怕缓和表达，不能来的意思清楚。",
          ],
        ),
      ],
      review: [
        [
          "Đổi lời mời thành hai câu đáp: nhận có nhu cầu và từ chối có thiện chí.",
          "Respond twice: acceptance with a need and refusal with goodwill.",
          "分别写接受且说明需要、拒绝且表达善意的回应。",
        ],
        [
          "Tìm câu khái quát ‘ai cũng’ rồi viết lại thành hỏi chủ cụ thể.",
          "Rewrite an everyone claim as a question to a specific host.",
          "把人人都的概括改为向具体主人询问。",
        ],
      ],
    },
    {
      title: [
        "Xác nhận yêu cầu ở nơi làm việc",
        "Clarifying a workplace request",
        "工作中确认要求",
      ],
      text: "安在学校的资料办公室做志愿工作，老师请他给新同学准备一份路线说明。老师：请把入口、服务台和电梯的位置写清楚，最好今天下午发给我。安：我想确认一下，是给第一次来学校的人看，还是给已经上过课的人看？老师：主要给第一次来的人，所以不要假设他们知道楼名。安：需要中文和英文两种版本吗？老师：这次先用中文，明天请另一位同学检查英文。安：我已经找到旧地图，可是地图上的服务台位置和上周不一样。管理员说现在移到一楼，不过我还没亲自看过。老师：先核实位置，再写成确定信息。安：好。如果今天来不及检查，我会先告诉您，不直接复制旧图。下午安到现场确认了入口和电梯，但服务台正在临时搬动。他发消息说明哪些已确认、哪些仍有变化，并建议明早再核对一次后发布。老师接受了这个安排。",
      translation: [
        "An tình nguyện ở văn phòng tài liệu, được giao hướng dẫn đường cho người mới: cửa vào, quầy và thang máy, mong gửi chiều nay. An hỏi đối tượng là lần đầu đến hay đã học; chủ yếu người mới nên không giả định biết tên tòa. Bản Trung làm trước, bản Anh kiểm tra ngày mai. Bản đồ cũ khác vị trí quầy mới quản lý nói tầng một nhưng An chưa tự xem. Cô yêu cầu xác minh. Chiều An xác nhận cửa và thang máy, quầy còn đang chuyển tạm; anh báo phần đã rõ, phần còn đổi, đề nghị sáng sau kiểm tra rồi công bố và được chấp nhận.",
        "An volunteers in the school information office and is asked to prepare directions identifying the entrance, service desk and lift, preferably this afternoon. He clarifies the audience: first-time visitors, who cannot be assumed to know building names. Chinese is prepared first; another student checks English tomorrow. An has an old map and a caretaker's update, but checks before presenting desk location as settled. On site the entrance and lift are confirmed while the desk is moving temporarily. He reports confirmed and changing details, proposes another check before morning publication, and the teacher agrees.",
        "安先确认说明的读者、语言和期望时间，再核查旧地图与管理员提供的信息。现场确认部分位置后发现服务台仍在临时搬动，因此没有把所有内容都写成固定事实。他说明已确认与待确认部分，提出次日复核发布，得到老师接受。",
      ],
      objectives: [
        [
          "Hỏi lại đối tượng, sản phẩm và thời hạn của yêu cầu.",
          "Clarify audience, deliverable and timing of a request.",
          "确认要求的对象、成果和时间。",
        ],
        [
          "Báo độ chắc chắn và đề xuất thời gian thực tế.",
          "Report certainty and propose realistic timing.",
          "说明确定程度并提出可行时间。",
        ],
      ],
      points: [
        point(
          [
            "Xác nhận thay vì lặp nguyên câu",
            "Clarify specific requirements",
            "针对要求确认",
          ],
          [
            "我想确认一下 mở yêu cầu kiểm tra nhẹ nhàng; 是…还是… hỏi hai khả năng cụ thể. 主要说明 phạm vi chủ yếu, không nhất thiết chỉ có duy nhất đối tượng ấy. 最好 hôm nay là mong muốn ưu tiên trong ngữ cảnh này, chưa tự bằng hạn bắt buộc; hỏi nếu ảnh hưởng chất lượng.",
            "我想确认一下 introduces a clarification; 是…还是… checks specific alternatives. 主要 identifies the main audience without necessarily excluding everyone else. 最好 today expresses a preference in this context, not automatically an absolute deadline; clarify if it affects accuracy.",
            "我想确认一下引出确认，是还是询问具体选项。主要说明重点范围，不必排除所有其他人。本课最好今天表示期望，不自动等同绝对期限，影响准确性时应继续询问。",
          ],
          [
            [
              "是给新同学看，还是给老同学看？",
              "Shì gěi xīn tóngxué kàn, háishì gěi lǎo tóngxué kàn?",
              "Dành cho người mới hay người đã học?",
              "Is it for new students or existing students?",
              "确认读者，帮助选择说明细节。",
            ],
            [
              "我想确认一下，今天必须发布吗？",
              "Wǒ xiǎng quèrèn yīxià, jīntiān bìxū fābù ma?",
              "Tôi muốn xác nhận, hôm nay bắt buộc công bố phải không?",
              "I would like to check: must it be published today?",
              "区分期望时间与必须期限。",
            ],
          ],
        ),
        point(
          [
            "Nguồn và phần chưa kiểm tra",
            "Sources and unverified details",
            "来源与待核实部分",
          ],
          [
            "管理员说… nêu nguồn nhưng chưa tự chứng minh chính xác hiện tại; 我亲自确认了… nêu việc đã kiểm tra trong phạm vi cụ thể. 正在临时搬动 cho biết vẫn biến đổi. 先…再… nêu thứ tự kiểm tra rồi công bố. Không dùng 已经确认 để bao phủ phần chưa xem; nói rõ giới hạn giúp hợp tác.",
            "管理员说 attributes a source without automatically establishing present accuracy; 我亲自确认了 states a scoped check. 正在临时搬动 marks ongoing change. 先…再… orders verification before publication. Do not use already confirmed for details never checked; stated limits support cooperation.",
            "管理员说说明来源，不自动证明当前准确；亲自确认了说明具体范围内的核查。正在临时搬动表示还在变化，先再安排核实后发布。已经确认不能覆盖未看的部分，说明边界有助合作。",
          ],
          [
            [
              "入口确认了，服务台还在搬动。",
              "Rùkǒu quèrèn le, fúwùtái hái zài bāndòng.",
              "Đã xác nhận lối vào, quầy vẫn đang chuyển.",
              "The entrance is confirmed; the desk is still moving.",
              "把不同确定程度分开说明。",
            ],
            [
              "先核对位置，再发布说明。",
              "Xiān héduì wèizhi, zài fābù shuōmíng.",
              "Đối chiếu vị trí trước rồi công bố hướng dẫn.",
              "Verify locations before publishing the guide.",
              "先再表达处理顺序。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "志愿工作|zhìyuàn gōngzuò|công việc tình nguyện|volunteer work|自愿提供帮助的工作;路线|lùxiàn|lộ trình|route|移动经过的路径;说明|shuōmíng|hướng dẫn giải thích|explanation guide|说明信息的文字或话语;最好|zuìhǎo|tốt nhất|preferably|表示优先建议;主要|zhǔyào|chủ yếu|mainly|重点方面;假设|jiǎshè|giả định|assume|暂以某情况为前提;楼名|lóumíng|tên tòa|building name|建筑的名称;亲自|qīnzì|đích thân|personally|本人直接进行;核实|héshí|xác minh|verify|检查真实性;临时|línshí|tạm thời|temporary|非长期安排;搬动|bāndòng|di chuyển vật|move relocate|改变物品位置;发布|fābù|công bố|publish|公开传达;接受|jiēshòu|chấp nhận|accept|认可并采纳;期限|qīxiàn|thời hạn|deadline period|规定的时间界限",
      ),
      questions: [
        choice(
          "路线说明主要给谁看？",
          ["第一次来学校的人", "只给管理员本人", "只给已经熟悉楼名的人"],
          "第一次来学校的人",
          "老师确认目标是初次到校者，因此需解释楼名和位置。",
        ),
        choice(
          "今天优先准备什么语言？",
          ["中文", "英文", "同时所有语言已确认版"],
          "中文",
          "这次先中文，明天由另一位同学检查英文。",
        ),
        choice(
          "安下午为什么没有直接发布完整固定位置？",
          ["服务台仍在临时搬动", "入口和电梯完全不存在", "老师禁止核实任何事"],
          "服务台仍在临时搬动",
          "他分开已确认和仍有变化的部分，建议再次核对。",
        ),
        choice(
          "要区分两类读者，哪句最具体？",
          [
            "是给新同学，还是给老同学看？",
            "你们已经发出中文说明了吗？",
            "明天服务台会不会搬动？",
          ],
          "是给新同学，还是给老同学看？",
          "还是问句列出待确认的两种选项。",
        ),
        choice(
          "本课‘最好今天发给我’一定是绝对期限吗？",
          [
            "不一定，可确认是否必须",
            "一定，无需考虑准确性",
            "表示已经昨天发完",
          ],
          "不一定，可确认是否必须",
          "最好表达期望，必要时确认强制期限。",
        ),
        choice(
          "没有亲自核实，怎样注明信息最准确？",
          [
            "管理员说在一楼，我还没核实。",
            "我亲自证明永远在一楼。",
            "已经全部确认，不知道在哪里。",
          ],
          "管理员说在一楼，我还没核实。",
          "来源和核实范围清楚，不夸大确定性。",
        ),
        typing(
          "补全：先核对位置，___发布说明。只输入表示后一步的字。",
          "再",
          "先再让核实先于发布。",
        ),
      ],
      pronunciation: [
        pron("核实；核对", "héshí; héduì", [
          "hé đều lên nhẹ theo thanh hai; phần sau shí và duì có âm đầu, vận mẫu khác nhau. Đừng đọc hai từ như cùng một cụm chỉ vì cùng chữ 核.",
          "Both start with rising hé, but shí and duì have distinct initials and finals. Sharing 核 does not make the whole words sound alike.",
          "两词都以二声hé开头，但实与对的声母韵母不同，不因同有核字而混读。",
        ]),
        pron("确认一下", "quèrèn yīxià", [
          "Pinyin giữ yī theo bản điệu trong 一下; khi nói trước xià thanh bốn thường nghe yíxià. Luyện câu hỏi rõ ngữ điệu, không làm biến mất âm rèn.",
          "Pinyin retains citation yī in 一下; before fourth-tone xià connected speech usually gives yíxià. Keep rèn audible in a clear question.",
          "一下常标本调yīxià，连读在四声下前一通常读yí；确认的认音节要清楚。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết cập nhật cho người giao việc: đối tượng, phần đã kiểm tra, phần chưa ổn định và lịch đề xuất.",
            "Write an update stating audience, verified details, changing information and a proposed schedule.",
            "向交办者写更新，说明读者、已核查部分、仍变化的信息及建议时间。",
          ],
          "路线说明主要给第一次来学校的人看，今天先准备中文。入口和电梯的位置我已经亲自确认了，可是服务台还在临时搬动，不能写成固定位置。我建议明早再核对一次后发布。如果必须今天发，我会把未确认部分注明，请您确认是否可以。",
          [
            "Đủ trạng thái, nguồn kiểm tra và yêu cầu quyết định tiếp theo.",
            "Include status, verification basis and the next decision needed.",
            "状态、核查依据和下一步需决定的问题完整。",
          ],
          [
            "Dùng 已经/还在/如果/请确认 phân biệt thực tế và đề nghị.",
            "Use 已经/还在/如果/请确认 to distinguish facts from proposals.",
            "用已经还在如果请确认区分事实与建议。",
          ],
        ),
        task(
          "speaking",
          [
            "Hỏi người giao việc ba điều cụ thể và nêu giới hạn của bản đồ cũ.",
            "Ask three concrete requirement questions and explain the old map's limitation.",
            "向交办者问三个具体要求，并说明旧地图的局限。",
          ],
          "我想确认一下，说明主要给第一次来的人看吗？这次先用中文，还是两种语言都要？今天必须发布吗？旧地图上的服务台位置可能不准确，我还没亲自核实。建议先看实际位置，再写说明，避免新同学按旧图走错。",
          [
            "Ba câu hỏi có mục đích và nêu lý do kiểm tra hữu ích cho người đọc.",
            "Ask three purposeful questions and explain reader-relevant verification.",
            "三个问题有目的，核查理由与读者需要有关。",
          ],
          [
            "Dùng 吗 và 还是 theo chức năng đúng, giữ 可能 giới hạn mức chắc chắn.",
            "Use 吗 and 还是 appropriately and calibrate certainty with 可能.",
            "吗与还是功能正确，用可能限制确定程度。",
          ],
        ),
      ],
      review: [
        [
          "Đổi một yêu cầu mơ hồ thành ba câu hỏi về người đọc, sản phẩm và hạn.",
          "Turn a vague request into audience, deliverable and deadline questions.",
          "把模糊要求改为读者、成果与期限三个问题。",
        ],
        [
          "Tạo hai cột đã xác nhận/chưa xác nhận cho thông báo địa điểm.",
          "Create confirmed/unconfirmed columns for a location notice.",
          "为地点通知建立已确认未确认两栏。",
        ],
      ],
    },
    {
      title: [
        "Tổng hợp: tổ chức, xử lý và báo cáo",
        "Capstone: organize, respond and report",
        "综合任务：组织、处理与汇报",
      ],
      text: "二手书活动结束后，安和林月向老师汇报。安：原计划星期六在院子里办，可是因为下雨，活动推迟到了星期日。林：我们已经提前通知参加者，只有收到确认的人才写进最终名单。安：星期日来了十五个人，比预想多三人。我们把桌子搬到墙边，留出通道，还请管理员检查入口。林：虽然场地小，但是大家能走动，说明的位置也看得懂。安：有一箱书被放错了地方，找了十分钟才找到。我们没有马上责怪谁，先根据标签和搬运记录检查。林：活动结束前，大部分书交换完了，剩下的按原主人的要求收好。安：有人建议下次增加英文说明，不过这次我们只试过中文，不能说两种语言的效果已经一样好。老师：你们知道哪些结果，也知道哪些还需要证据。请把流程、问题和下一步写下来。两人决定下次先检查标签，再做小范围试用，并询问不同读者的意见。",
      translation: [
        "Sau buổi sách cũ, An và Lâm báo cáo: mưa thứ bảy nên hoãn chủ nhật; đã báo người tham gia và chỉ đưa người xác nhận vào danh sách cuối. Mười lăm người đến, hơn dự tính ba. Bàn kê sát tường, giữ lối đi, nhờ quản lý kiểm tra cửa. Tuy chỗ nhỏ, người đi lại được và đọc hiểu hướng dẫn. Một thùng bị đặt sai, tìm mười phút; nhóm kiểm nhãn, nhật ký thay vì trách ngay. Phần lớn sách đổi xong, phần còn lại cất theo chủ. Bản Anh mới là đề xuất chưa thử, không khẳng định hiệu quả ngang Trung. Họ sẽ ghi quy trình, vấn đề, bước tiếp: kiểm nhãn, thử nhỏ, hỏi nhiều nhóm đọc.",
        "After the book exchange An and Lin report that Saturday rain led to a Sunday postponement. Participants were informed and only confirmed people entered the final list. Fifteen attended, three above expectation. Tables were moved against the wall with clear access checked by the caretaker. Although small, the venue allowed movement and understandable directions. A misplaced box took ten minutes to find; labels and records were checked before blame. Most exchanges finished and remaining books were kept according to owners' wishes. English directions are proposed but untested, so equal effectiveness is not claimed. Next steps are better labels, a small trial and feedback from different readers.",
        "活动汇报结合条件改变、通知确认、人数比较、把字句整理和被字句问题描述。小组按记录找回错放书箱，区分已完成结果与仍未验证的英文方案。老师要求写清流程、问题和下一步，两人计划检查标签、小范围试用并收集不同读者意见。",
      ],
      objectives: [
        [
          "Tích hợp kết quả, điều kiện, 把/被 và so sánh trong báo cáo liền mạch.",
          "Integrate outcomes, conditions, 把/被 and comparison in a coherent report.",
          "在连贯汇报中综合结果、条件、把被及比较。",
        ],
        [
          "Phân biệt thành quả quan sát được với đề xuất cần thử nghiệm.",
          "Distinguish observed outcomes from proposals needing trials.",
          "区分已观察结果与需要试用的建议。",
        ],
      ],
      points: [
        point(
          [
            "Kể quá trình có cấu trúc",
            "Structure a process report",
            "有结构地汇报过程",
          ],
          [
            "Dùng 原计划→因为…所以/nhánh đổi→实际结果→问题→下一步. 把 nêu xử lý vật đã biết, 被 nêu vật chịu tác động, bổ ngữ nêu kết quả. Không dồn tất cả mẫu vào một câu dài; mỗi cấu trúc phải phục vụ thông tin cụ thể. 比 so sánh với mốc rõ, như 比预想多三人.",
            "Organize original plan, changed conditions, actual outcome, problem and next step. 把 describes handling, 被 affected objects, and complements outcomes. Do not cram every pattern into one long sentence: each should serve specific information. Comparisons need a clear baseline, such as three more than expected.",
            "按原计划、条件变化、实际结果、问题和下一步组织汇报。把说明处置，被突出受影响对象，补语说明结果。不要把所有句型塞进长句，每个结构应服务具体信息；比较要有明确基准。",
          ],
          [
            [
              "因为下雨，活动推迟到星期日。",
              "Yīnwèi xià yǔ, huódòng tuīchí dào xīngqīrì.",
              "Vì mưa, hoạt động hoãn đến chủ nhật.",
              "Rain postponed the event until Sunday.",
              "交代条件变化和实际调整。",
            ],
            [
              "我们把桌子搬到墙边。",
              "Wǒmen bǎ zhuōzi bān dào qiángbiān.",
              "Chúng tôi kê bàn sát tường.",
              "We moved the tables against the wall.",
              "说明已知物品的处理结果。",
            ],
          ],
        ),
        point(
          [
            "Giới hạn kết luận và thử bước tiếp",
            "Limit claims and test next steps",
            "限制结论并试用下一步",
          ],
          [
            "只试过中文 giới hạn kinh nghiệm; 不能说… đã tốt như nhau vì chưa có chứng cứ cho bản Anh. 虽然…但是 thừa nhận không gian nhỏ nhưng kết quả có thể tốt trong lần này, không chứng minh mọi lần. 建议先…再… biến đề xuất thành bước có thể kiểm tra thay vì hứa hiệu quả.",
            "只试过中文 limits experience: equal English effectiveness cannot be claimed without a trial. 虽然…但是 can acknowledge a small venue and a successful observed event without proving every future event. 建议先…再… makes a proposal checkable rather than promising outcomes.",
            "只试过中文限定经验范围，未经试用不能声称英文效果相同。虽然但是可承认场地小而本次结果可用，不证明每次都有效。建议先再把提议转为可核查步骤，不承诺未证实效果。",
          ],
          [
            [
              "我们只试过中文，还没试过英文。",
              "Wǒmen zhǐ shì guo Zhōngwén, hái méi shì guo Yīngwén.",
              "Mới thử bản Trung, chưa thử bản Anh.",
              "We have tried only Chinese, not English yet.",
              "区分经验范围与未试部分。",
            ],
            [
              "建议先检查标签，再做小范围试用。",
              "Jiànyì xiān jiǎnchá biāoqiān, zài zuò xiǎo fànwéi shìyòng.",
              "Đề nghị kiểm nhãn trước rồi thử phạm vi nhỏ.",
              "Check labels first, then run a small trial.",
              "把下一步安排成可执行顺序。",
            ],
          ],
        ),
      ],
      vocabulary: vocab(
        "汇报|huìbào|báo cáo lại|brief report|向有关人员说明情况;原计划|yuán jìhuà|kế hoạch ban đầu|original plan|最初的安排;参加者|cānjiāzhě|người tham gia|participant|加入活动的人;最终|zuìzhōng|cuối cùng|final|经过过程后的结果;预想|yùxiǎng|dự tính|expectation|事前估计;墙边|qiángbiān|sát tường|beside the wall|靠近墙的位置;标签|biāoqiān|nhãn|label|标明物品信息的小标记;搬运|bānyùn|vận chuyển|transport carry|移动运送物品;交换|jiāohuàn|trao đổi|exchange|相互更换物品;剩下|shèng xià|còn lại|remain|部分使用后的余量;效果|xiàoguǒ|hiệu quả|effect|行动产生的结果;流程|liúchéng|quy trình|process|办理事情的步骤;试用|shìyòng|dùng thử|trial use|先使用并观察;小范围|xiǎo fànwéi|phạm vi nhỏ|small scale|有限的涉及范围",
      ),
      questions: [
        choice(
          "实际活动在哪一天？",
          ["星期日", "星期六", "星期五晚上"],
          "星期日",
          "因星期六下雨推迟到星期日。",
        ),
        choice(
          "原来预想来多少人？",
          ["十二人", "十五人", "十八人"],
          "十二人",
          "实际十五，比预想多三，所以预想十二。",
        ),
        choice(
          "书箱放错以后，他们先怎样处理？",
          ["查标签和记录", "直接责怪一个人", "放弃所有书不找"],
          "查标签和记录",
          "他们根据可查信息寻找，没有先凭猜测归责。",
        ),
        choice(
          "选择突出受影响书箱的句子。",
          [
            "一箱书被放错了地方。",
            "我们把书箱放在墙边。",
            "书箱的标签写得很清楚。",
          ],
          "一箱书被放错了地方。",
          "被加动作及结果，书箱成为受影响对象。",
        ),
        choice(
          "只试过中文，能得出哪个结论？",
          ["英文效果还需试用", "英文已经一样好", "所有读者必定看懂"],
          "英文效果还需试用",
          "中文试用不等于验证英文或所有读者理解。",
        ),
        choice(
          "哪句表达合理下一步？",
          [
            "先查标签，再小范围试用。",
            "因为一次成功，永远不用查。",
            "没试过，所以已经证明最好。",
          ],
          "先查标签，再小范围试用。",
          "下一步可执行且能提供新的观察依据。",
        ),
        typing(
          "补全：实际来了十五人，比预想___三人。只输入表示数量增加的字。",
          "多",
          "比加多及数量差说明实际超过基准。",
        ),
      ],
      pronunciation: [
        pron("交换完了；剩下", "jiāohuàn wán le; shèng xià", [
          "Nối động từ với kết quả nhưng giữ huàn/wán khác âm đầu; le nhẹ ở cuối. Trong 剩下, cả hai âm bản điệu thanh bốn, thường âm đầu xuống ngắn hơn khi nối, không cần ép hai lần nhấn mạnh như nhau.",
          "Connect the verb and result while distinguishing huàn from wán; final le is light. In two connected fourth tones the first fall is often shorter, without equal forced stress.",
          "换与完声母区别，动词结果连成组，了轻读。剩下两个四声连读时前音下降常较短，不必两次同样用力。",
        ]),
        pron("标签；流程；汇报", "biāoqiān; liúchéng; huìbào", [
          "Đọc ba từ theo nhóm âm tiết có nghĩa, chú ý q trong qiān có hơi bật. Dừng sau phần kết quả trước khi sang vấn đề hoặc bước tiếp để người nghe theo được báo cáo.",
          "Read each as a meaningful syllable group, with aspiration in qiān. Pause between outcomes, problems and next steps so the report remains easy to follow.",
          "三词按意义组读，签的q送气清楚；结果、问题、下一步之间适当停顿，使汇报易懂。",
        ]),
      ],
      tasks: [
        task(
          "writing",
          [
            "Viết báo cáo một hoạt động: kế hoạch, thay đổi, hai kết quả, sự cố được xử lý và bước thử tiếp chưa khẳng định thành công.",
            "Write an event report with plan, change, two outcomes, a resolved incident and an unproven next trial.",
            "写活动汇报，包含计划变化、两项结果、已处理问题及尚未证明有效的下一步试用。",
          ],
          "原计划星期六交换二手书，因为下雨，活动推迟到星期日。我们提前通知参加者，实际来了十五人，比预想多三人。把桌子搬到墙边后，通道保持畅通。一箱书被放错了位置，我们按标签找到了。大部分书交换完了，剩下的收好。下次建议先检查标签，再试用英文说明；英文效果还没有验证。",
          [
            "Có tiến trình, kết quả, giải quyết và giới hạn kết luận.",
            "Include sequence, outcomes, recovery and limits on conclusions.",
            "过程、结果、处理与结论限制完整。",
          ],
          [
            "Dùng đúng ít nhất bốn loại: so sánh, kết quả, 把, 被, điều kiện/liên kết.",
            "Use at least four types accurately: comparison, result, 把, 被 and conditional/linking structures.",
            "准确使用至少四类比较结果把被及条件连接结构。",
          ],
        ),
        task(
          "speaking",
          [
            "Báo cáo hai phút rồi mời câu hỏi về điều chưa kiểm chứng; không đọc nguyên mẫu.",
            "Give a two-minute report and invite questions about unverified points without reading the model verbatim.",
            "做约两分钟汇报，邀请对未验证部分提问，不逐字朗读范例。",
          ],
          "这次活动因为下雨改到星期日，参加人数比预想多。我们把桌子搬到墙边，请管理员检查了入口。虽然场地小，但是通道能走，中文说明也看得懂。一个书箱被放错了，我们查记录找到了。英文说明还没试过，建议下次先小范围试用，再问不同读者意见。你们想确认哪一部分？",
          [
            "Trình bày liền mạch, kết quả riêng đề xuất và sẵn sàng hỏi đáp.",
            "Give a coherent report, separate outcomes from proposals and invite clarification.",
            "汇报连贯，结果与建议分开，能邀请确认。",
          ],
          [
            "Chọn mẫu phục vụ ý, không nhét tất cả cấu trúc vào câu dài.",
            "Choose patterns that serve meaning instead of cramming every structure into a long sentence.",
            "句型服务意义，不把所有结构塞进长句。",
          ],
        ),
      ],
      review: [
        [
          "Đối chiếu báo cáo với đọc: câu nào có chứng cứ, câu nào mới là đề xuất?",
          "Compare the report with the reading: which claims have evidence and which are proposals?",
          "对照汇报与课文，区分有证据陈述与建议。",
        ],
        [
          "Sau một ngày kể lại sự cố bằng 被 rồi cách xử lý bằng 把 và kết quả.",
          "A day later recount the incident with 被, the action with 把 and the result.",
          "隔天用被说问题、把说处理，再说明结果。",
        ],
      ],
    },
  ] satisfies Draft[]
).map(make);

export const lessons = initialLessons.map(withFullThirdBandRendition);
