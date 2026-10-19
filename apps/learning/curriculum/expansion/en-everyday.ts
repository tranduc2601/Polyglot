import type { ContentLesson } from "../../content.js";
import { buildLesson, choice, typing, point, task } from "../en-a1.js";
import { writingTask } from "../writing-progression.js";
import { phoneticSpans } from "../../../../packages/contracts/learning-unit.js";
import { phoneticSourceRevision } from "../../phonetics.js";

type Triple = [string, string, string];
type Draft = {
  title: Triple;
  text: string;
  vi: string;
  zh: string;
  objectives: Triple[];
  points: NonNullable<ContentLesson["unit"]>["teachingPoints"];
  vocabulary: [string, string, string, string][];
  questions: ReturnType<typeof choice>[];
  write: ["word" | "sentence", string];
  speak: [Triple, string];
  sound: [string, string[], Triple];
  review: Triple;
};
const speakingRubric: Triple[] = [
  [
    "Dùng mẫu câu của bài để diễn đạt ý rõ ràng.",
    "Use the lesson pattern to express a clear meaning.",
    "用本课句型清楚表达意思。",
  ],
  [
    "Nói rõ thông tin được yêu cầu và thử lại chỗ còn vấp.",
    "Include the requested detail and retry any difficult part.",
    "说出要求的信息，并重练不流利的部分。",
  ],
];

const drafts: Draft[] = [
  {
    title: [
      "Số điện thoại trên thẻ liên lạc",
      "Numbers on a contact card",
      "联系卡上的数字",
    ],
    text: "I am at an English club. The teacher gives me a contact card. I write my name and my phone number. My number is five, two, nine, one. The teacher reads it back: five, two, nine, one. I say yes. Now the teacher has the right number.",
    vi: "Tôi đang ở câu lạc bộ tiếng Anh. Giáo viên đưa cho tôi một thẻ liên lạc. Tôi viết tên và số điện thoại của mình. Số của tôi là năm, hai, chín, một. Giáo viên đọc lại: năm, hai, chín, một. Tôi nói đúng rồi. Giờ giáo viên đã có đúng số.",
    zh: "我在英语俱乐部。老师给我一张联系卡。我写下姓名和电话号码。我的号码是五、二、九、一。老师读回来：五、二、九、一。我说对了。现在老师有了正确的号码。",
    objectives: [
      [
        "Đọc từng chữ số trong một số liên lạc.",
        "Read a contact number one digit at a time.",
        "逐个读出联系号码中的数字。",
      ],
      [
        "Xác nhận số khi người khác đọc lại.",
        "Confirm a number when someone reads it back.",
        "别人复述号码时进行确认。",
      ],
    ],
    points: [
      point(
        ["Đọc từng số", "Read each digit", "逐个读数字"],
        [
          "Số liên lạc được đọc từng chữ số; giữ đúng thứ tự.",
          "Read a contact number digit by digit, keeping its order.",
          "联系号码逐个读数字，顺序不能变。",
        ],
        [["five, two, nine, one", "năm, hai, chín, một", "五、二、九、一"]],
      ),
      point(
        ["Xác nhận thông tin", "Confirm the information", "确认信息"],
        [
          "Dùng yes khi người nghe đọc lại đúng; nếu sai, đọc lại phần cần sửa.",
          "Say yes when the repeated number is correct; otherwise repeat the part to fix.",
          "复述正确时说yes，否则重读需要纠正的部分。",
        ],
        [
          [
            "Yes. My number is five, two, nine, one.",
            "Đúng rồi. Số của tôi là năm, hai, chín, một.",
            "对。我的号码是五、二、九、一。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["number", "số", "a digit or a series of digits", "数字；号码"],
      ["card", "thẻ", "a small piece of paper for information", "卡片"],
    ],
    questions: [
      {
        ...choice(
          "Listen. What is the first number?",
          ["five", "two", "nine", "one"],
          0,
          "The number starts with five: five, two, nine, one.",
        ),
        skill: "listening",
      },
      choice(
        "What does the learner write?",
        [
          "A name and a phone number",
          "A price and a day",
          "A room and a time",
          "A book and a color",
        ],
        0,
        "The learner says: I write my name and my phone number.",
      ),
      choice(
        "Why does the teacher read the number back?",
        [
          "To check that it is right",
          "To ask for a book",
          "To change the learner's name",
          "To close the club",
        ],
        0,
        "The learner confirms it, so the teacher has the right number.",
      ),
      typing(
        "Complete: My ___ is five, two, nine, one.",
        "number",
        "Number names the series of digits on the contact card.",
      ),
    ],
    write: ["word", "number"],
    speak: [
      [
        "Đọc số five, two, nine, one rồi xác nhận đó là số của bạn.",
        "Read five, two, nine, one and confirm that it is your number.",
        "读出five、two、nine、one，并确认这是你的号码。",
      ],
      "My number is five, two, nine, one. Yes, that is right.",
    ],
    sound: [
      "My number is five.",
      ["maɪ", "ˈnʌmbɚ", "ɪz", "faɪv"],
      [
        "Nhấn âm đầu của number; giữ /v/ cuối five.",
        "Stress the first syllable of number and keep the final /v/ in five.",
        "number重音在第一音节，five保留词尾/v/。",
      ],
    ],
    review: [
      "Che bài và đọc lại bốn chữ số theo đúng thứ tự.",
      "Hide the passage and recall the four digits in order.",
      "遮住课文，按顺序回忆四个数字。",
    ],
  },
  {
    title: [
      "Một quyển sách, hai cây bút",
      "One book, two pens",
      "一本书，两支笔",
    ],
    text: "Our English class has a small table. There is one book on the table. There are two pens next to the book. I take one pen and give the other pen to Sam. We open the book together. We need one book, but we need two pens for our names.",
    vi: "Lớp tiếng Anh của chúng tôi có một chiếc bàn nhỏ. Có một quyển sách trên bàn. Có hai cây bút cạnh quyển sách. Tôi lấy một cây bút và đưa cây còn lại cho Sam. Chúng tôi cùng mở sách. Chúng tôi cần một quyển sách nhưng cần hai cây bút để viết tên.",
    zh: "我们的英语课有一张小桌子。桌上有一本书。书旁边有两支笔。我拿一支，把另一支给萨姆。我们一起打开书。我们需要一本书，但是要用两支笔写名字。",
    objectives: [
      [
        "Phân biệt một đồ vật và nhiều đồ vật.",
        "Distinguish one object from more than one.",
        "区分一个和多个物品。",
      ],
      [
        "Thêm s vào dạng số nhiều thông thường.",
        "Add s to a regular plural noun.",
        "给规则复数名词加s。",
      ],
    ],
    points: [
      point(
        ["Một và nhiều", "One and more than one", "单数与复数"],
        [
          "Dùng one book cho một quyển; dùng two books khi có hai quyển.",
          "Use one book for one item and two books for two items.",
          "一本说one book，两本说two books。",
        ],
        [["one pen; two pens", "một cây bút; hai cây bút", "一支笔；两支笔"]],
      ),
      point(
        ["Đối chiếu với tình huống", "Check the situation", "核对情境"],
        [
          "Số người và số đồ vật không nhất thiết giống nhau: hai người có thể dùng chung một quyển sách.",
          "The number of people and objects can differ: two people can share one book.",
          "人数和物品数量可以不同，两个人可以共用一本书。",
        ],
        [
          [
            "We need one book and two pens.",
            "Chúng tôi cần một quyển sách và hai cây bút.",
            "我们需要一本书和两支笔。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["book", "quyển sách", "pages joined together for reading", "书"],
      ["pen", "bút", "an object used for writing", "笔"],
    ],
    questions: [
      {
        ...choice(
          "Listen. How many pens are on the table at first?",
          ["One", "Two", "Three", "Four"],
          1,
          "The passage says there are two pens next to the book.",
        ),
        skill: "listening",
      },
      choice(
        "Who gets the other pen?",
        ["The teacher", "Sam", "A new student", "No one"],
        1,
        "The speaker gives the other pen to Sam.",
      ),
      choice(
        "Which phrase is correct for two items?",
        ["two pen", "two pens", "one pens", "a pens"],
        1,
        "A regular plural adds s: one pen, two pens.",
      ),
      typing(
        "Write the plural of book.",
        "books",
        "Add s to book to make the regular plural books.",
      ),
    ],
    write: ["word", "books"],
    speak: [
      [
        "Nói lớp có một quyển sách và hai cây bút, rồi nói bạn dùng một cây bút.",
        "Say the class has one book and two pens, then say you use one pen.",
        "说出班里有一本书和两支笔，再说你用一支笔。",
      ],
      "We have one book and two pens. I use one pen.",
    ],
    sound: [
      "One book. Two books.",
      ["wʌn", "bʊk", "tuː", "bʊks"],
      [
        "So sánh book với books; đọc /s/ cuối books mà không thêm một âm tiết.",
        "Compare book and books; keep final /s/ without adding a syllable.",
        "比较book与books，读出词尾/s/，不要另加音节。",
      ],
    ],
    review: [
      "Không nhìn mẫu, nói dạng một và dạng hai của book và pen.",
      "Without the model, say the one-item and two-item forms of book and pen.",
      "不看范例，说出book和pen的单数与复数形式。",
    ],
  },
  {
    title: [
      "Xin nhắc lại tên",
      "Asking for a name again",
      "请对方再说一遍名字",
    ],
    text: "A new student sits next to me. She says her name, but the room is noisy. I say, Please say it again. She says, My name is Kim. I ask, K, I, M? She says yes. I write Kim on my card. Now I know her name and its three letters.",
    vi: "Một học viên mới ngồi cạnh tôi. Bạn ấy nói tên nhưng phòng ồn. Tôi nói: Làm ơn nói lại. Bạn ấy nói: Tên tôi là Kim. Tôi hỏi: K, I, M phải không? Bạn ấy nói đúng rồi. Tôi viết Kim lên thẻ. Giờ tôi biết tên bạn ấy và ba chữ cái của tên đó.",
    zh: "一名新同学坐在我旁边。她说了名字，但房间很吵。我说：请再说一遍。她说：我叫Kim。我问：K、I、M，对吗？她说对。我把Kim写在卡片上。现在我知道她的名字，也知道名字的三个字母了。",
    objectives: [
      [
        "Xin người khác nhắc lại khi nghe chưa rõ.",
        "Ask someone to repeat when you do not hear clearly.",
        "听不清时请对方重复。",
      ],
      [
        "Kiểm tra cách viết tên bằng chữ cái.",
        "Check a name by spelling its letters.",
        "用字母核对名字的拼写。",
      ],
    ],
    points: [
      point(
        [
          "Nhờ nhắc lại lịch sự",
          "Ask politely for repetition",
          "礼貌地请人重复",
        ],
        [
          "Please say it again giúp bạn hỏi lại thay vì đoán điều chưa nghe rõ.",
          "Please say it again asks for repetition instead of guessing unclear information.",
          "Please say it again用于请人重复，不必猜测没听清的信息。",
        ],
        [["Please say it again.", "Làm ơn nói lại.", "请再说一遍。"]],
      ),
      point(
        ["Kiểm tra từng chữ", "Check the letters", "核对每个字母"],
        [
          "Đọc từng chữ cái rồi chờ người đó xác nhận trước khi ghi tên.",
          "Read the letters individually and wait for confirmation before writing the name.",
          "逐个读字母，等对方确认后再写名字。",
        ],
        [
          [
            "K, I, M? Yes, Kim.",
            "K, I, M phải không? Đúng rồi, Kim.",
            "K、I、M吗？对，Kim。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["again", "lại; lần nữa", "one more time", "再；又"],
      ["letter", "chữ cái", "one written symbol in an alphabet", "字母"],
    ],
    questions: [
      {
        ...choice(
          "Listen. What is the student's name?",
          ["Kim", "Sam", "Lan", "Mai"],
          0,
          "The student says: My name is Kim.",
        ),
        skill: "listening",
      },
      choice(
        "Why does the speaker ask again?",
        [
          "The room is noisy",
          "The card is blue",
          "The student is late",
          "The teacher has a book",
        ],
        0,
        "The speaker does not hear clearly because the room is noisy.",
      ),
      choice(
        "Which response politely asks for repetition?",
        [
          "Please say it again.",
          "My name is Kim.",
          "I have a card.",
          "We need two pens.",
        ],
        0,
        "Please say it again asks the other person to repeat.",
      ),
      typing(
        "Complete: Please say it ___.",
        "again",
        "Again means one more time.",
      ),
    ],
    write: ["sentence", "Please say it again."],
    speak: [
      [
        "Xin nhắc lại tên rồi hỏi tên đó có phải Kim không.",
        "Ask for the name again, then check whether it is Kim.",
        "请对方再说一遍名字，然后确认是不是Kim。",
      ],
      "Please say it again. Is your name Kim? K, I, M?",
    ],
    sound: [
      "Please say it again.",
      ["pliːz", "seɪ", "ɪt", "əˈɡɛn"],
      [
        "Nhấn âm sau của again; giữ /z/ ở cuối please.",
        "Stress the second syllable of again and keep /z/ at the end of please.",
        "again重音在第二音节，please词尾保留/z/。",
      ],
    ],
    review: [
      "Nói một câu xin nhắc lại và đánh vần một tên ngắn.",
      "Say a request for repetition and spell one short name.",
      "说一句请人重复的话，并拼读一个简短的名字。",
    ],
  },
  {
    title: ["Tìm đúng chiếc túi", "Finding the right bag", "找到正确的包"],
    text: "There are two bags by the door. One bag is blue and one bag is red. My bag is blue. A student points to the red bag and asks, Is this your bag? I say no. I point to the blue bag. This is my bag. My English book is inside it.",
    vi: "Có hai chiếc túi cạnh cửa. Một chiếc màu xanh dương và một chiếc màu đỏ. Túi của tôi màu xanh dương. Một học viên chỉ chiếc túi đỏ và hỏi: Đây có phải túi của bạn không? Tôi nói không. Tôi chỉ chiếc túi xanh dương. Đây là túi của tôi. Sách tiếng Anh của tôi ở bên trong.",
    zh: "门旁边有两个包，一个是蓝色的，一个是红色的。我的包是蓝色的。一名同学指着红色的包问：这是你的包吗？我说不是。我指着蓝色的包说：这是我的包。我的英语书在里面。",
    objectives: [
      [
        "Dùng màu sắc để xác định một đồ vật.",
        "Identify an object by its color.",
        "用颜色辨认物品。",
      ],
      [
        "Trả lời câu hỏi xác nhận đồ vật của mình.",
        "Answer a question confirming which object is yours.",
        "回答确认物品归属的问题。",
      ],
    ],
    points: [
      point(
        ["Tính từ chỉ màu", "Color adjectives", "颜色形容词"],
        [
          "Đặt màu sau is trong câu mô tả: My bag is blue.",
          "Put the color after is in a description: My bag is blue.",
          "描述时颜色可放在is后面：My bag is blue。",
        ],
        [
          [
            "My bag is blue.",
            "Túi của tôi màu xanh dương.",
            "我的包是蓝色的。",
          ],
        ],
      ),
      point(
        ["Chỉ và xác nhận", "Point and confirm", "指认与确认"],
        [
          "Dùng this khi chỉ đồ vật gần mình; có thể trả lời no rồi chỉ đồ vật đúng.",
          "Use this when pointing to a nearby object; say no and identify the correct one if needed.",
          "指近处物品时用this；如有必要，先说no再指出正确的物品。",
        ],
        [["This is my bag.", "Đây là túi của tôi.", "这是我的包。"]],
      ),
    ],
    vocabulary: [
      ["blue", "màu xanh dương", "the color of a clear daytime sky", "蓝色"],
      ["red", "màu đỏ", "a color like a ripe tomato", "红色"],
    ],
    questions: [
      {
        ...choice(
          "Listen. What color is the speaker's bag?",
          ["Red", "Blue", "Green", "Black"],
          1,
          "The speaker says: My bag is blue.",
        ),
        skill: "listening",
      },
      choice(
        "Where are the bags?",
        ["On a chair", "By the door", "In a book", "At a bus stop"],
        1,
        "The first sentence places the two bags by the door.",
      ),
      choice(
        "Why does the speaker say no?",
        [
          "The book is missing",
          "The other student points to the red bag",
          "The room is closed",
          "Both bags are blue",
        ],
        1,
        "The speaker owns the blue bag, but the other student points to the red one.",
      ),
      typing(
        "Complete: My bag is ___, not red.",
        "blue",
        "Blue identifies the speaker's bag.",
      ),
    ],
    write: ["sentence", "This is my blue bag."],
    speak: [
      [
        "Mô tả chiếc túi xanh dương và nói quyển sách ở bên trong.",
        "Describe the blue bag and say the book is inside it.",
        "描述蓝色的包，并说明书在里面。",
      ],
      "This is my bag. My bag is blue. My book is inside it.",
    ],
    sound: [
      "This bag is blue.",
      ["ðɪs", "bæɡ", "ɪz", "bluː"],
      [
        "Đặt đầu lưỡi nhẹ giữa hai hàm răng cho /ð/ trong this; nối /b/ và /l/ của blue.",
        "Place the tongue tip lightly between the teeth for /ð/ in this; join /b/ and /l/ in blue.",
        "this中的/ð/让舌尖轻触上下牙之间，blue的/b/和/l/连续发出。",
      ],
    ],
    review: [
      "Nhìn một đồ vật gần bạn và nói màu của nó bằng một câu.",
      "Look at a nearby object and say its color in a sentence.",
      "看身边一件物品，用一句话说出它的颜色。",
    ],
  },
  {
    title: ["Đến lớp đúng giờ", "Arriving for class", "按时上课"],
    text: "My English class starts at nine fifteen. I arrive at nine. The teacher is not in the room yet, so I wait fifteen minutes. Another student asks, Is the class at nine? I say, No, it is at nine fifteen. We look at the clock and wait together.",
    vi: "Lớp tiếng Anh của tôi bắt đầu lúc chín giờ mười lăm. Tôi đến lúc chín giờ. Giáo viên chưa có trong phòng nên tôi chờ mười lăm phút. Một học viên khác hỏi: Lớp bắt đầu lúc chín giờ phải không? Tôi nói: Không, lúc chín giờ mười lăm. Chúng tôi nhìn đồng hồ và cùng chờ.",
    zh: "我的英语课九点十五分开始。我九点到。老师还没进教室，所以我等十五分钟。另一位同学问：九点上课吗？我说：不是，九点十五分。我们看着钟，一起等。",
    objectives: [
      [
        "Nói giờ và phút của một lịch học.",
        "Say the hour and minutes of a class time.",
        "说出上课时间的小时和分钟。",
      ],
      [
        "Sửa một giờ bị nghe nhầm.",
        "Correct a misunderstood time.",
        "纠正听错的时间。",
      ],
    ],
    points: [
      point(
        ["Giờ rồi phút", "Hour then minutes", "先小时后分钟"],
        [
          "Nine fifteen là chín giờ mười lăm, không phải chín giờ năm mươi.",
          "Nine fifteen means fifteen minutes past nine, not nine fifty.",
          "Nine fifteen是九点十五分，不是九点五十分。",
        ],
        [
          [
            "It is nine fifteen.",
            "Bây giờ là chín giờ mười lăm.",
            "现在九点十五分。",
          ],
        ],
      ),
      point(
        ["At với giờ", "At with a time", "时间前用at"],
        [
          "Dùng at trước giờ của một sự kiện.",
          "Use at before the time of an event.",
          "事件的具体时间前用at。",
        ],
        [
          [
            "The class starts at nine fifteen.",
            "Lớp bắt đầu lúc chín giờ mười lăm.",
            "课程九点十五分开始。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["clock", "đồng hồ", "something that shows the time", "钟"],
      ["wait", "chờ", "stay until someone or something is ready", "等"],
    ],
    questions: [
      {
        ...choice(
          "Listen. When does the class start?",
          ["At nine", "At nine fifty", "At nine fifteen", "At ten"],
          2,
          "The class starts at nine fifteen. The speaker arrives earlier, at nine.",
        ),
        skill: "listening",
      },
      choice(
        "How long does the speaker wait?",
        ["Five minutes", "Ten minutes", "Fifteen minutes", "Fifty minutes"],
        2,
        "The speaker says: I wait fifteen minutes.",
      ),
      choice(
        "Which word completes: The class starts ___ nine fifteen?",
        ["on", "in", "at", "to"],
        2,
        "Use at before a specific clock time.",
      ),
      typing(
        "Complete the class time: nine ___.",
        "fifteen",
        "The class starts at nine fifteen, not at nine.",
      ),
    ],
    write: ["word", "nine fifteen"],
    speak: [
      [
        "Nói bạn đến lúc chín giờ và lớp bắt đầu lúc chín giờ mười lăm.",
        "Say you arrive at nine and the class starts at nine fifteen.",
        "说明你九点到，九点十五分上课。",
      ],
      "I arrive at nine. My English class starts at nine fifteen.",
    ],
    sound: [
      "It is nine fifteen.",
      ["ɪt", "ɪz", "naɪn", "ˌfɪfˈtiːn"],
      [
        "Nhấn âm cuối teen của fifteen để phân biệt với fifty.",
        "Stress the final teen in fifteen to distinguish it from fifty.",
        "fifteen重读最后的teen，以区别于fifty。",
      ],
    ],
    review: [
      "Không nhìn bài, nói giờ đến và giờ bắt đầu lớp.",
      "Without the passage, say the arrival time and the class time.",
      "不看课文，说出到达时间和上课时间。",
    ],
  },
  {
    title: ["Ba buổi học trong tuần", "Three classes in a week", "一周三次课"],
    text: "I have English class on Monday, Wednesday and Friday. On Monday, I read with Kim. On Wednesday, we listen and speak. On Friday, we write short words. Tuesday is a free day. I have no English class on Tuesday, but I read my notes at home for ten minutes.",
    vi: "Tôi có lớp tiếng Anh vào thứ Hai, thứ Tư và thứ Sáu. Thứ Hai tôi đọc cùng Kim. Thứ Tư chúng tôi nghe và nói. Thứ Sáu chúng tôi viết các từ ngắn. Thứ Ba là ngày rảnh. Tôi không có lớp tiếng Anh vào thứ Ba nhưng đọc lại ghi chép ở nhà trong mười phút.",
    zh: "我星期一、星期三和星期五上英语课。星期一，我和Kim一起读书。星期三，我们练习听和说。星期五，我们写短单词。星期二没有课。星期二我不上英语课，但在家看十分钟笔记。",
    objectives: [
      [
        "Tìm ngày và hoạt động trong lịch ngắn.",
        "Find a day and its activity in a short schedule.",
        "在简短日程中找到日期与活动。",
      ],
      [
        "Dùng on để nói ngày học.",
        "Use on to name a class day.",
        "用on说明上课的星期。",
      ],
    ],
    points: [
      point(
        ["On với ngày", "On with a day", "星期前用on"],
        [
          "Dùng on Monday khi nói một việc diễn ra vào thứ Hai.",
          "Use on Monday to say an activity happens on that day.",
          "说活动在星期一进行时，用on Monday。",
        ],
        [["I study on Monday.", "Tôi học vào thứ Hai.", "我星期一学习。"]],
      ),
      point(
        ["Có và không có lớp", "Class and no class", "有课与没课"],
        [
          "I have no English class cho biết không có lớp, không có nghĩa là bạn không được tự học.",
          "I have no English class means there is no class, but you may still study independently.",
          "I have no English class表示没课，不表示不能自学。",
        ],
        [
          [
            "I have no class on Tuesday.",
            "Tôi không có lớp vào thứ Ba.",
            "我星期二没课。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["Monday", "thứ Hai", "the day after Sunday", "星期一"],
      ["Wednesday", "thứ Tư", "the day between Tuesday and Thursday", "星期三"],
    ],
    questions: [
      {
        ...choice(
          "Listen. What do the students do on Wednesday?",
          [
            "Write names",
            "Read with a teacher",
            "Stay at home",
            "Listen and speak",
          ],
          3,
          "The passage says: On Wednesday, we listen and speak.",
        ),
        skill: "listening",
      },
      choice(
        "Which day has no English class?",
        ["Monday", "Wednesday", "Friday", "Tuesday"],
        3,
        "Tuesday is a free day, though the learner reviews notes at home.",
      ),
      choice(
        "Which sentence uses the day correctly?",
        [
          "I study at Monday.",
          "I study in Monday.",
          "I study to Monday.",
          "I study on Monday.",
        ],
        3,
        "Use on before the name of a day.",
      ),
      typing(
        "Complete: On ___, we write short words.",
        "Friday",
        "Writing short words is the Friday activity.",
      ),
    ],
    write: ["sentence", "I study on Monday."],
    speak: [
      [
        "Nói bạn học thứ Hai, thứ Tư và thứ Sáu; thứ Ba không có lớp.",
        "Say you study on Monday, Wednesday and Friday, and have no class on Tuesday.",
        "说明你星期一、三、五学习，星期二没课。",
      ],
      "I study on Monday, Wednesday and Friday. I have no class on Tuesday.",
    ],
    sound: [
      "I study on Monday.",
      ["aɪ", "ˈstʌdi", "ɑn", "ˈmʌndeɪ"],
      [
        "Nhấn âm đầu của study và Monday; không đọc từng chữ cái của tên ngày.",
        "Stress the first syllables of study and Monday; say the day as a word.",
        "study和Monday都重读第一音节，星期名称作为单词读。",
      ],
    ],
    review: [
      "Che lịch và nhớ lại ba ngày có lớp cùng một ngày rảnh.",
      "Hide the schedule and recall the three class days and one free day.",
      "遮住日程，回忆三个上课日和一个没课的日子。",
    ],
  },
  {
    title: ["Chọn món cho bữa trưa", "Choosing lunch", "选择午饭"],
    text: "Sam and I have lunch after class. I like rice, so I choose rice and eggs. Sam likes noodles. He does not choose rice today. We both have water. Sam asks, Do you like noodles? I say yes, but today I want rice. We sit at a small table and eat together.",
    vi: "Sam và tôi ăn trưa sau giờ học. Tôi thích cơm nên chọn cơm và trứng. Sam thích mì. Hôm nay bạn ấy không chọn cơm. Cả hai chúng tôi đều uống nước. Sam hỏi: Bạn thích mì không? Tôi nói có, nhưng hôm nay tôi muốn ăn cơm. Chúng tôi ngồi ở một chiếc bàn nhỏ và ăn cùng nhau.",
    zh: "下课后我和萨姆吃午饭。我喜欢米饭，所以选了米饭和鸡蛋。萨姆喜欢面条，今天没选米饭。我们都喝水。萨姆问：你喜欢面条吗？我说喜欢，但今天想吃米饭。我们坐在一张小桌子旁一起吃饭。",
    objectives: [
      [
        "Nói một sở thích ăn uống bằng I like.",
        "State a food preference with I like.",
        "用I like表达饮食喜好。",
      ],
      [
        "Phân biệt sở thích chung với lựa chọn hôm nay.",
        "Distinguish a general preference from today's choice.",
        "区分平时的喜好和今天的选择。",
      ],
    ],
    points: [
      point(
        ["Like và likes", "Like and likes", "Like与likes"],
        [
          "Dùng I like với bản thân; khi chủ ngữ là Sam hoặc he, thêm s thành likes.",
          "Use I like for yourself; with Sam or he, use likes.",
          "主语是I时用like，主语是Sam或he时用likes。",
        ],
        [
          [
            "I like rice. Sam likes noodles.",
            "Tôi thích cơm. Sam thích mì.",
            "我喜欢米饭，萨姆喜欢面条。",
          ],
        ],
      ),
      point(
        ["Hôm nay muốn gì", "What you want today", "今天想吃什么"],
        [
          "Có thể thích nhiều món nhưng chỉ chọn một món hôm nay; but nối hai ý khác nhau.",
          "You can like several foods and choose one today; but connects the different ideas.",
          "可以喜欢多种食物，但今天只选一种，but连接不同的意思。",
        ],
        [
          [
            "I like noodles, but today I want rice.",
            "Tôi thích mì nhưng hôm nay muốn ăn cơm.",
            "我喜欢面条，但今天想吃米饭。",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "rice",
        "cơm; gạo",
        "a grain often eaten cooked with meals",
        "米饭；大米",
      ],
      ["noodles", "mì", "long thin pieces of food made from flour", "面条"],
    ],
    questions: [
      {
        ...choice(
          "Listen. What does Sam choose?",
          ["Rice", "Noodles", "Eggs only", "A sandwich"],
          1,
          "Sam likes noodles and does not choose rice today.",
        ),
        skill: "listening",
      },
      choice(
        "What do both learners drink?",
        ["Tea", "Water", "Milk", "Coffee"],
        1,
        "The passage says: We both have water.",
      ),
      choice(
        "Does the speaker dislike noodles?",
        [
          "Yes, always",
          "No; the speaker likes noodles but wants rice today",
          "The passage says nothing about noodles",
          "Yes, because Sam likes them",
        ],
        1,
        "The speaker answers yes to liking noodles, then explains today's different choice.",
      ),
      typing("Complete: I ___ rice.", "like", "With I, use like without s."),
    ],
    write: ["sentence", "I like rice."],
    speak: [
      [
        "Nói bạn thích cơm, Sam thích mì và cả hai uống nước.",
        "Say you like rice, Sam likes noodles and both of you have water.",
        "说明你喜欢米饭，萨姆喜欢面条，你们都喝水。",
      ],
      "I like rice. Sam likes noodles. We both have water with lunch.",
    ],
    sound: [
      "I like rice.",
      ["aɪ", "laɪk", "raɪs"],
      [
        "Phân biệt đầu lưỡi chạm lợi của /l/ trong like với /r/ trong rice; rice kết thúc bằng /s/.",
        "Touch the ridge behind the teeth for /l/ in like; avoid that contact for /r/ in rice. Keep final /s/.",
        "like的/l/舌尖接触上齿后的齿龈，rice的/r/不这样接触，词尾保留/s/。",
      ],
    ],
    review: [
      "Nói một món bạn thích rồi một món bạn muốn ăn hôm nay.",
      "Name one food you like and one food you want today.",
      "说出一种你喜欢的食物和一种你今天想吃的食物。",
    ],
  },
  {
    title: ["Hỏi giá ở cửa hàng", "Asking the price", "询问价格"],
    text: "I go to a small shop before class. I need a notebook and a pencil. I ask, How much is the notebook? The shopkeeper says, It is six dollars. The pencil is two dollars. That is eight dollars together. I give the shopkeeper ten dollars and get two dollars back.",
    vi: "Tôi đến một cửa hàng nhỏ trước giờ học. Tôi cần một quyển vở và một cây bút chì. Tôi hỏi: Quyển vở bao nhiêu tiền? Người bán nói: Sáu đô la. Bút chì giá hai đô la. Tổng cộng là tám đô la. Tôi đưa người bán mười đô la và nhận lại hai đô la.",
    zh: "上课前我去一家小商店。我需要一本笔记本和一支铅笔。我问：笔记本多少钱？店主说：六美元。铅笔两美元，一共八美元。我给店主十美元，找回两美元。",
    objectives: [
      [
        "Hỏi giá một đồ vật bằng How much is.",
        "Ask an item's price with How much is.",
        "用How much is询问一件物品的价格。",
      ],
      [
        "Nhận ra giá từng món và số tiền trả lại.",
        "Identify an item's price and the change returned.",
        "识别单件价格和找回的钱。",
      ],
    ],
    points: [
      point(
        ["Hỏi giá một món", "Ask about one item's price", "询问单件价格"],
        [
          "Dùng How much is trước tên một món đồ; the chỉ món đã biết trong tình huống.",
          "Use How much is before one item's name; the identifies the item in the situation.",
          "询问一件物品用How much is，the指情境中已明确的物品。",
        ],
        [
          [
            "How much is the notebook?",
            "Quyển vở bao nhiêu tiền?",
            "这本笔记本多少钱？",
          ],
        ],
      ),
      point(
        ["Dollar và dollars", "Dollar and dollars", "Dollar与dollars"],
        [
          "Một đô la là one dollar; với số lớn hơn một, dùng dollars.",
          "Say one dollar for one; use dollars for a number greater than one.",
          "一美元说one dollar，数量大于一时用dollars。",
        ],
        [["It is six dollars.", "Giá sáu đô la.", "价格是六美元。"]],
      ),
    ],
    vocabulary: [
      [
        "notebook",
        "quyển vở",
        "a book of pages for your own writing",
        "笔记本",
      ],
      ["price", "giá", "the money needed to buy something", "价格"],
    ],
    questions: [
      {
        ...choice(
          "Listen. How much is the notebook?",
          ["Two dollars", "Eight dollars", "Six dollars", "Ten dollars"],
          2,
          "The shopkeeper says the notebook is six dollars.",
        ),
        skill: "listening",
      },
      choice(
        "How much do the two items cost together?",
        ["Two dollars", "Six dollars", "Eight dollars", "Ten dollars"],
        2,
        "The passage states: That is eight dollars together.",
      ),
      choice(
        "Which question asks for the notebook's price?",
        [
          "Where is the notebook?",
          "What color is the notebook?",
          "How much is the notebook?",
          "Who has the notebook?",
        ],
        2,
        "How much asks the price; where asks a place and what color asks a color.",
      ),
      typing(
        "Complete: The notebook is six ___.",
        "dollars",
        "Six is more than one, so use the plural dollars.",
      ),
    ],
    write: ["word", "six dollars"],
    speak: [
      [
        "Hỏi giá quyển vở rồi trả lời giá sáu đô la.",
        "Ask the notebook's price, then answer that it is six dollars.",
        "询问笔记本的价格，然后回答六美元。",
      ],
      "How much is the notebook? It is six dollars. I need one notebook.",
    ],
    sound: [
      "It is six dollars.",
      ["ɪt", "ɪz", "sɪks", "ˈdɑlɚz"],
      [
        "Giữ cụm /ks/ của six và âm /z/ cuối dollars.",
        "Keep the /ks/ ending in six and final /z/ in dollars.",
        "six保留词尾/ks/，dollars保留词尾/z/。",
      ],
    ],
    review: [
      "Hỏi giá một món bằng How much is, rồi trả lời với số và dollars.",
      "Ask an item's price with How much is, then answer with a number and dollars.",
      "用How much is询问一件物品的价格，再用数字加dollars回答。",
    ],
  },
  {
    title: ["Mô tả phòng học", "Describing the classroom", "描述教室"],
    text: "Our new classroom is small. There is one window near the door. There are two tables and three chairs. My book is on a table. Kim asks, Are there four chairs? I count them and say no. There are three chairs. We put one chair by the window for the teacher.",
    vi: "Phòng học mới của chúng tôi nhỏ. Có một cửa sổ gần cửa ra vào. Có hai chiếc bàn và ba chiếc ghế. Sách của tôi nằm trên bàn. Kim hỏi: Có bốn chiếc ghế phải không? Tôi đếm rồi nói không. Có ba chiếc ghế. Chúng tôi đặt một chiếc cạnh cửa sổ cho giáo viên.",
    zh: "我们的新教室很小。门旁边有一扇窗。教室里有两张桌子和三把椅子。我的书在桌上。Kim问：有四把椅子吗？我数了一下说：不是，有三把。我们把一把椅子放在窗旁给老师坐。",
    objectives: [
      [
        "Dùng there is và there are để mô tả phòng.",
        "Use there is and there are to describe a room.",
        "用there is和there are描述房间。",
      ],
      [
        "Kiểm tra số lượng khi nghe câu hỏi.",
        "Check a quantity when you hear a question.",
        "听到问题时核对数量。",
      ],
    ],
    points: [
      point(
        ["There is với một vật", "There is for one item", "一个物品用there is"],
        [
          "Dùng there is trước danh từ số ít để nói có một vật ở đâu đó.",
          "Use there is before a singular noun to say one item is present.",
          "用there is加单数名词表示某处有一个物品。",
        ],
        [["There is one window.", "Có một cửa sổ.", "有一扇窗。"]],
      ),
      point(
        [
          "There are với nhiều vật",
          "There are for several items",
          "多个物品用there are",
        ],
        [
          "Dùng there are với danh từ số nhiều; thêm s vào chair khi có nhiều ghế.",
          "Use there are with a plural noun; add s to chair for several chairs.",
          "复数名词前用there are，多把椅子时chair加s。",
        ],
        [["There are three chairs.", "Có ba chiếc ghế.", "有三把椅子。"]],
      ),
    ],
    vocabulary: [
      ["chair", "ghế", "a seat for one person", "椅子"],
      ["window", "cửa sổ", "an opening with glass in a wall", "窗户"],
    ],
    questions: [
      {
        ...choice(
          "Listen. How many chairs are there?",
          ["One", "Two", "Four", "Three"],
          3,
          "The speaker counts and confirms there are three chairs, not four.",
        ),
        skill: "listening",
      },
      choice(
        "Where is the window?",
        [
          "Above a table",
          "Behind the teacher",
          "Under a chair",
          "Near the door",
        ],
        3,
        "The passage says there is one window near the door.",
      ),
      choice(
        "Which sentence matches two tables?",
        [
          "There is two tables.",
          "There are one table.",
          "There is table two.",
          "There are two tables.",
        ],
        3,
        "Two tables is plural, so it takes there are.",
      ),
      typing(
        "Complete: There ___ three chairs.",
        "are",
        "Use are with the plural three chairs.",
      ),
    ],
    write: ["sentence", "There are three chairs."],
    speak: [
      [
        "Nói trong phòng có một cửa sổ, hai bàn và ba ghế.",
        "Say the room has one window, two tables and three chairs.",
        "说明房间里有一扇窗、两张桌子和三把椅子。",
      ],
      "There is one window. There are two tables and three chairs in the room.",
    ],
    sound: [
      "There are two chairs.",
      ["ðɛr", "ɑr", "tuː", "tʃɛrz"],
      [
        "Giữ âm đầu /tʃ/ của chairs và âm /z/ cuối từ; không thêm một nguyên âm sau đó.",
        "Keep initial /tʃ/ and final /z/ in chairs without adding a vowel after the word.",
        "chairs保留词首/tʃ/和词尾/z/，词后不要另加元音。",
      ],
    ],
    review: [
      "Quan sát phòng và tạo một câu there is cùng một câu there are.",
      "Look around a room and make one there is sentence and one there are sentence.",
      "观察房间，各说一句there is和there are。",
    ],
  },
  {
    title: [
      "Làm theo hai chỉ dẫn",
      "Following two instructions",
      "按顺序完成两个指令",
    ],
    text: "The teacher gives us two instructions. First, open your book at page two. Then, write your name at the top of the page. I open my book, find page two and write Lan. Sam writes his name first, but his book is still closed. I show him what to do first.",
    vi: "Giáo viên cho chúng tôi hai chỉ dẫn. Đầu tiên, mở sách ở trang hai. Sau đó, viết tên ở đầu trang. Tôi mở sách, tìm trang hai và viết Lan. Sam viết tên trước nhưng sách vẫn đóng. Tôi chỉ cho bạn ấy việc cần làm đầu tiên.",
    zh: "老师给我们两个指令。先把书翻到第二页，再在页面上方写下名字。我打开书，找到第二页，写下Lan。萨姆先写了名字，但他的书还关着。我告诉他首先该做什么。",
    objectives: [
      [
        "Nhận biết thứ tự first và then.",
        "Recognize the sequence first and then.",
        "识别first和then表示的先后顺序。",
      ],
      [
        "Thực hiện chỉ dẫn mở sách và viết tên.",
        "Follow instructions to open a book and write a name.",
        "按指令打开书并写名字。",
      ],
    ],
    points: [
      point(
        [
          "Động từ bắt đầu chỉ dẫn",
          "Start an instruction with a verb",
          "指令以动词开头",
        ],
        [
          "Open và write có thể đứng đầu câu chỉ dẫn; không cần đặt you trước chúng.",
          "Open and write can begin an instruction without a preceding you.",
          "Open和write可直接用于指令开头，不必在前面加you。",
        ],
        [["Open your book.", "Mở sách ra.", "打开你的书。"]],
      ),
      point(
        ["First rồi then", "First, then", "先做，再做"],
        [
          "First đánh dấu bước đầu; then cho biết việc tiếp theo.",
          "First marks the initial step; then introduces the next action.",
          "First表示第一步，then引出接下来的动作。",
        ],
        [
          [
            "First, open your book. Then, write your name.",
            "Đầu tiên mở sách. Sau đó viết tên.",
            "先打开书，再写名字。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["open", "mở", "make something no longer closed", "打开"],
      ["page", "trang", "one side of a sheet in a book", "页"],
    ],
    questions: [
      {
        ...choice(
          "Listen. What should the students do first?",
          [
            "Write Sam",
            "Open the book at page two",
            "Close the book",
            "Give the teacher a pen",
          ],
          1,
          "The first instruction is to open the book at page two.",
        ),
        skill: "listening",
      },
      choice(
        "Where should the name go?",
        [
          "On a chair",
          "At the top of the page",
          "By the door",
          "Under the book",
        ],
        1,
        "The second instruction places the name at the top of the page.",
      ),
      choice(
        "What does then mean in the instructions?",
        [
          "Before the first step",
          "The next action",
          "The wrong page",
          "The teacher's name",
        ],
        1,
        "Then introduces the action after the first step.",
      ),
      typing(
        "Complete the instruction: ___ your book.",
        "Open",
        "Open is the action needed before finding page two.",
      ),
    ],
    write: ["sentence", "Open your book."],
    speak: [
      [
        "Đưa hai chỉ dẫn theo thứ tự: mở sách rồi viết tên.",
        "Give two instructions in order: open the book, then write a name.",
        "按顺序说两个指令：打开书，再写名字。",
      ],
      "First, open your book at page two. Then, write your name.",
    ],
    sound: [
      "Open your book.",
      ["ˈoʊpən", "jʊr", "bʊk"],
      [
        "Nhấn âm đầu của open; book dùng /ʊ/ ngắn, không kéo dài thành /uː/.",
        "Stress the first syllable of open; book has short /ʊ/, not long /uː/.",
        "open重读第一音节，book用短元音/ʊ/，不要读成长/uː/。",
      ],
    ],
    review: [
      "Không nhìn bài, nói hai bước với first và then theo đúng thứ tự.",
      "Without the passage, give the two steps using first and then in order.",
      "不看课文，用first和then按顺序说出两步。",
    ],
  },
  {
    title: ["Nói về khả năng", "Saying what you can do", "说明自己会做什么"],
    text: "Our club plans a day at the pool. Sam can swim, and Kim can swim too. I cannot swim yet. I tell the teacher before we go. The teacher says I can join the games by the pool. I can draw, so I make a picture for our club instead.",
    vi: "Câu lạc bộ của chúng tôi lên kế hoạch đi bể bơi một ngày. Sam biết bơi và Kim cũng biết bơi. Tôi chưa biết bơi. Tôi nói với giáo viên trước khi đi. Giáo viên bảo tôi có thể tham gia trò chơi bên bể bơi. Tôi biết vẽ nên vẽ một bức tranh cho câu lạc bộ.",
    zh: "俱乐部计划去游泳池活动一天。萨姆会游泳，Kim也会。我还不会游泳。出发前我告诉老师。老师说我可以参加泳池边的游戏。我会画画，所以给俱乐部画了一幅画。",
    objectives: [
      [
        "Dùng can và cannot để nói khả năng.",
        "Use can and cannot to describe ability.",
        "用can和cannot描述能力。",
      ],
      [
        "Chọn một hoạt động phù hợp với khả năng đã nêu.",
        "Choose an activity that matches a stated ability.",
        "根据说明的能力选择活动。",
      ],
    ],
    points: [
      point(
        ["Can cộng động từ", "Can plus a verb", "Can加动词原形"],
        [
          "Sau can, dùng động từ nguyên dạng như swim hoặc draw, không thêm to hay s.",
          "After can, use the base verb, such as swim or draw, without to or s.",
          "can后用swim或draw等动词原形，不加to或s。",
        ],
        [["Sam can swim.", "Sam biết bơi.", "萨姆会游泳。"]],
      ),
      point(
        ["Nói chưa làm được", "Say what you cannot do yet", "说明暂时不会的事"],
        [
          "Cannot cho biết chưa có khả năng đó; yet giúp nói rằng bạn có thể học sau này.",
          "Cannot expresses lack of an ability; yet leaves open learning it later.",
          "Cannot表示目前不会，yet说明以后仍有可能学会。",
        ],
        [
          [
            "I cannot swim yet, but I can draw.",
            "Tôi chưa biết bơi nhưng biết vẽ.",
            "我还不会游泳，但是会画画。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["swim", "bơi", "move through water using your body", "游泳"],
      ["draw", "vẽ", "make a picture with lines", "画画"],
    ],
    questions: [
      {
        ...choice(
          "Listen. Who cannot swim yet?",
          ["Sam", "Kim", "The speaker", "Everyone in the club"],
          2,
          "The speaker says I cannot swim yet. Sam and Kim can swim.",
        ),
        skill: "listening",
      },
      choice(
        "What does the speaker make for the club?",
        ["A new pool", "A contact card", "A picture", "A notebook"],
        2,
        "The speaker can draw and makes a picture for the club.",
      ),
      choice(
        "Which sentence correctly uses can?",
        ["I can to draw.", "I can draws.", "I can draw.", "I can drawing."],
        2,
        "Use the base verb after can: I can draw.",
      ),
      typing(
        "Complete: I ___ swim yet, but I can draw.",
        "cannot",
        "Cannot states the ability the speaker does not have yet.",
      ),
    ],
    write: ["sentence", "I can draw."],
    speak: [
      [
        "Nói Sam biết bơi, bạn chưa biết bơi nhưng biết vẽ.",
        "Say Sam can swim, you cannot swim yet and you can draw.",
        "说明萨姆会游泳，你还不会游泳，但是会画画。",
      ],
      "Sam can swim. I cannot swim yet, but I can draw a picture.",
    ],
    sound: [
      "I can swim.",
      ["aɪ", "kæn", "swɪm"],
      [
        "Nối /s/ với /w/ đầu swim, không thêm nguyên âm giữa hai phụ âm.",
        "Join initial /s/ and /w/ in swim without inserting a vowel between them.",
        "swim词首/s/和/w/连续发出，中间不要另加元音。",
      ],
    ],
    review: [
      "Tạo một câu can và một câu cannot đúng với bản thân.",
      "Make one can sentence and one cannot sentence that are true for you.",
      "根据自己的情况各说一句can和cannot。",
    ],
  },
  {
    title: [
      "Chiếc áo này và chiếc áo kia",
      "This shirt and that jacket",
      "这件衬衫和那件外套",
    ],
    text: "I am at a clothes shop with Kim. A green shirt is beside me, and a red jacket is on a high shelf across the room. I point to the shirt and say, This shirt is green. Kim points across the room and says, That jacket is red. I choose the green shirt.",
    vi: "Tôi đang ở cửa hàng quần áo với Kim. Một chiếc áo sơ mi xanh lá ở cạnh tôi, còn một chiếc áo khoác đỏ nằm trên kệ cao phía bên kia phòng. Tôi chỉ áo sơ mi và nói: Chiếc áo này màu xanh lá. Kim chỉ sang bên kia phòng và nói: Chiếc áo khoác kia màu đỏ. Tôi chọn áo sơ mi xanh lá.",
    zh: "我和Kim在服装店。一件绿色衬衫在我旁边，一件红色外套放在房间另一边的高架子上。我指着衬衫说：这件衬衫是绿色的。Kim指向房间另一边说：那件外套是红色的。我选了绿色衬衫。",
    objectives: [
      [
        "Dùng this cho vật gần và that cho vật ở xa.",
        "Use this for a nearby item and that for a distant one.",
        "用this指近处物品，用that指远处物品。",
      ],
      [
        "Kết hợp tên quần áo với màu sắc.",
        "Combine a clothing word with its color.",
        "结合服装名称与颜色进行描述。",
      ],
    ],
    points: [
      point(
        ["This ở gần", "This for nearby", "近处用this"],
        [
          "Dùng this với một đồ vật ở gần người nói trong tình huống.",
          "Use this for one item near the speaker in the situation.",
          "说话人附近的单件物品用this。",
        ],
        [
          [
            "This shirt is green.",
            "Chiếc áo sơ mi này màu xanh lá.",
            "这件衬衫是绿色的。",
          ],
        ],
      ),
      point(
        ["That ở xa", "That for farther away", "远处用that"],
        [
          "Dùng that để chỉ một vật ở xa hơn; vẫn dùng is với một đồ vật.",
          "Use that for an item farther away; one item still takes is.",
          "较远的一件物品用that，单件物品仍用is。",
        ],
        [
          [
            "That jacket is red.",
            "Chiếc áo khoác kia màu đỏ.",
            "那件外套是红色的。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["shirt", "áo sơ mi", "a piece of clothing for the upper body", "衬衫"],
      [
        "jacket",
        "áo khoác",
        "an outer piece of clothing for the upper body",
        "外套",
      ],
    ],
    questions: [
      {
        ...choice(
          "Listen. What does the speaker choose?",
          ["A red shirt", "A green jacket", "A red jacket", "A green shirt"],
          3,
          "The final sentence says the speaker chooses the green shirt.",
        ),
        skill: "listening",
      },
      choice(
        "Where is the jacket?",
        [
          "Beside the speaker",
          "Under the shirt",
          "On a low table nearby",
          "On a high shelf across the room",
        ],
        3,
        "The red jacket is on a high shelf across the room.",
      ),
      choice(
        "Which word refers to the distant jacket?",
        ["This", "Here", "These", "That"],
        3,
        "That identifies one item farther away, such as the jacket across the room.",
      ),
      typing(
        "Complete: This shirt is ___, not red.",
        "green",
        "The nearby shirt is green; the distant jacket is red.",
      ),
    ],
    write: ["sentence", "This shirt is green."],
    speak: [
      [
        "Mô tả áo sơ mi gần bạn và áo khoác ở xa với this và that.",
        "Describe the nearby shirt and the distant jacket with this and that.",
        "用this和that描述近处的衬衫与远处的外套。",
      ],
      "This shirt is green. That jacket is red. I choose the green shirt.",
    ],
    sound: [
      "This shirt is green.",
      ["ðɪs", "ʃɝt", "ɪz", "ɡriːn"],
      [
        "Luồng hơi /ʃ/ của shirt đi qua khe hẹp; giữ /t/ cuối từ trước is.",
        "Let air pass through a narrow channel for /ʃ/ in shirt; keep its final /t/ before is.",
        "shirt的/ʃ/让气流通过窄缝，接is前保留词尾/t/。",
      ],
    ],
    review: [
      "Chỉ một vật gần và một vật xa, tạo câu với this và that.",
      "Point to one near item and one far item and make sentences with this and that.",
      "各指一件近处和远处的物品，用this和that造句。",
    ],
  },
  {
    title: [
      "Xin nước một cách lịch sự",
      "Asking for water politely",
      "礼貌地要水",
    ],
    text: "It is break time at the English club. My water bottle is empty. There is water on the teacher's desk, so I ask, Can I have water, please? The teacher gives me a cup. I say thank you. Kim has a full bottle, so she does not need a cup of water.",
    vi: "Đến giờ nghỉ ở câu lạc bộ tiếng Anh. Bình nước của tôi đã hết. Có nước trên bàn giáo viên nên tôi hỏi: Cho em xin nước được không ạ? Giáo viên đưa cho tôi một cốc. Tôi nói cảm ơn. Bình của Kim còn đầy nên bạn ấy không cần một cốc nước.",
    zh: "英语俱乐部到休息时间了。我的水瓶空了。老师桌上有水，于是我问：请问可以给我些水吗？老师给了我一杯。我说谢谢。Kim的水瓶是满的，所以她不需要一杯水。",
    objectives: [
      [
        "Xin một thứ cần thiết bằng Can I have.",
        "Ask for something you need with Can I have.",
        "用Can I have请求需要的东西。",
      ],
      [
        "Dùng please và thank you đúng lượt nói.",
        "Use please and thank you at the appropriate turns.",
        "在合适的对话轮次使用please和thank you。",
      ],
    ],
    points: [
      point(
        ["Một lời xin lịch sự", "A polite request", "礼貌的请求"],
        [
          "Can I have cộng thứ bạn cần là lời xin; thêm please để thể hiện lịch sự.",
          "Can I have plus the item is a request; add please to make it polite.",
          "Can I have加需要的东西构成请求，加please表示礼貌。",
        ],
        [
          [
            "Can I have water, please?",
            "Cho tôi xin nước được không?",
            "请问可以给我些水吗？",
          ],
        ],
      ),
      point(
        ["Cảm ơn sau khi nhận", "Thank the other person", "收到后道谢"],
        [
          "Dùng thank you khi người khác giúp; không cần lặp lại lời xin sau khi đã nhận được đồ.",
          "Say thank you when someone helps; you need not repeat the request after receiving the item.",
          "别人帮忙后说thank you，拿到物品后不必重复请求。",
        ],
        [
          [
            "Thank you for the water.",
            "Cảm ơn vì đã cho tôi nước.",
            "谢谢你给我水。",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["empty", "trống; đã hết", "having nothing inside", "空的"],
      ["cup", "cốc", "a small container for a drink", "杯子"],
    ],
    questions: [
      {
        ...choice(
          "Listen. Why does the speaker ask for water?",
          [
            "The bottle is empty",
            "The book is closed",
            "Kim wants a pen",
            "The class is at ten",
          ],
          0,
          "The speaker says the water bottle is empty before making the request.",
        ),
        skill: "listening",
      },
      choice(
        "Who gives the speaker a cup?",
        ["The teacher", "Kim", "Sam", "A shopkeeper"],
        0,
        "The teacher responds to the request and gives the speaker a cup.",
      ),
      choice(
        "Which phrase politely asks for water?",
        [
          "Can I have water, please?",
          "My book is blue.",
          "There are three chairs.",
          "I study on Monday.",
        ],
        0,
        "Can I have water, please? makes a request, unlike the statements in the other options.",
      ),
      typing(
        "Complete: Can I have water, ___?",
        "please",
        "Please makes the request polite.",
      ),
    ],
    write: ["sentence", "Can I have water, please?"],
    speak: [
      [
        "Xin nước một cách lịch sự rồi cảm ơn khi nhận được.",
        "Ask politely for water and thank the person after receiving it.",
        "礼貌地要水，并在收到后道谢。",
      ],
      "Can I have water, please? My bottle is empty. Thank you for the water.",
    ],
    sound: [
      "Can I have water?",
      ["kæn", "aɪ", "hæv", "ˈwɔtɚ"],
      [
        "Giữ /v/ cuối have; water nhấn âm đầu, âm t có thể nhẹ trong giọng Mỹ.",
        "Keep final /v/ in have. Stress the first syllable of water; American /t/ may be a light tap.",
        "have保留词尾/v/，water重读第一音节，美式/t/可轻弹。",
      ],
    ],
    review: [
      "Nhớ lại một lời xin có please và một lời cảm ơn.",
      "Recall one request with please and one expression of thanks.",
      "回忆一句带please的请求和一句感谢的话。",
    ],
  },
  {
    title: [
      "Đọc thông báo trước cửa lớp",
      "Reading a classroom notice",
      "读教室门口的通知",
    ],
    text: "I see a short notice on the classroom door. It says, Please close the door. Class starts at ten. I read it before I go in. I open the door, enter the room and close the door behind me. Sam is outside. I tell him the class starts at ten.",
    vi: "Tôi thấy một thông báo ngắn trên cửa lớp. Thông báo ghi: Vui lòng đóng cửa. Lớp bắt đầu lúc mười giờ. Tôi đọc trước khi vào. Tôi mở cửa, bước vào phòng rồi đóng cửa sau lưng. Sam đang ở ngoài. Tôi nói với bạn ấy lớp bắt đầu lúc mười giờ.",
    zh: "我看到教室门上有一张简短通知，上面写着：请关门，十点上课。我进去前先读了通知。我开门进教室，然后把门关上。萨姆在外面，我告诉他十点上课。",
    objectives: [
      [
        "Tìm hành động và thời gian trong thông báo ngắn.",
        "Find an action and a time in a short notice.",
        "在简短通知中找到要求的动作和时间。",
      ],
      [
        "Chọn hành động phù hợp sau khi đọc.",
        "Choose the appropriate action after reading.",
        "读完通知后选择合适的行动。",
      ],
    ],
    points: [
      point(
        [
          "Thông báo yêu cầu làm gì",
          "Find the requested action",
          "找到要求的动作",
        ],
        [
          "Động từ close cho biết phải đóng cửa sau khi đi vào; open có nghĩa ngược lại.",
          "Close asks you to shut the door after entering; open means the opposite.",
          "Close表示进入后关门，open意思相反。",
        ],
        [["Please close the door.", "Vui lòng đóng cửa.", "请关门。"]],
      ),
      point(
        [
          "Tách hai thông tin",
          "Separate two pieces of information",
          "区分两条信息",
        ],
        [
          "Một thông báo có thể vừa đưa chỉ dẫn vừa ghi giờ; đọc cả hai câu để không bỏ sót.",
          "A notice can give an instruction and a time; read both sentences so neither is missed.",
          "通知可同时包含指令和时间，两句都读才能避免遗漏。",
        ],
        [["Class starts at ten.", "Lớp bắt đầu lúc mười giờ.", "十点上课。"]],
      ),
    ],
    vocabulary: [
      [
        "notice",
        "thông báo",
        "a written message giving information or instructions",
        "通知",
      ],
      ["close", "đóng", "make something no longer open", "关闭"],
    ],
    questions: [
      {
        ...choice(
          "Listen. When does the class start?",
          ["At nine", "At nine fifteen", "At twelve", "At ten"],
          3,
          "The notice says: Class starts at ten.",
        ),
        skill: "listening",
      },
      choice(
        "Where is the notice?",
        ["Inside a book", "On a bus", "Under a table", "On the classroom door"],
        3,
        "The speaker sees the notice on the classroom door.",
      ),
      choice(
        "What should someone do after entering?",
        [
          "Leave the door open",
          "Remove the notice",
          "Start at nine",
          "Close the door",
        ],
        3,
        "The instruction is Please close the door, and the speaker closes it after entering.",
      ),
      typing(
        "Complete the notice: Please ___ the door.",
        "close",
        "Close is the action requested by the notice.",
      ),
    ],
    write: ["sentence", "Please close the door."],
    speak: [
      [
        "Đọc lại hai thông tin: đóng cửa và lớp bắt đầu lúc mười giờ.",
        "Repeat the two messages: close the door and class starts at ten.",
        "复述两条信息：请关门，十点上课。",
      ],
      "Please close the door. Class starts at ten. I tell Sam the class time.",
    ],
    sound: [
      "Please close the door.",
      ["pliːz", "kloʊz", "ðə", "dɔr"],
      [
        "Động từ close ở đây kết thúc bằng /z/, không phải /s/.",
        "The verb close here ends in /z/, not /s/.",
        "这里close是动词，词尾读/z/，不是/s/。",
      ],
    ],
    review: [
      "Che thông báo và nhớ lại cả hành động lẫn giờ bắt đầu.",
      "Hide the notice and recall both the requested action and start time.",
      "遮住通知，回忆要求的动作和开始时间。",
    ],
  },
  {
    title: [
      "Xác nhận giờ và chỗ hẹn",
      "Confirming a meeting",
      "确认见面时间和地点",
    ],
    text: "I send Kim a short message. Meet me at ten by the library door. Kim asks, Inside the library? I say no, by the door outside. She reads the message again and says, At ten, by the library door. I say yes. Now we know both the time and the place.",
    vi: "Tôi gửi Kim một tin nhắn ngắn: Gặp tôi lúc mười giờ cạnh cửa thư viện. Kim hỏi: Bên trong thư viện phải không? Tôi nói không, ở cạnh cửa phía ngoài. Bạn ấy đọc lại tin nhắn và nói: Lúc mười giờ, cạnh cửa thư viện. Tôi nói đúng rồi. Giờ cả hai đã biết giờ và địa điểm.",
    zh: "我给Kim发了一条短消息：十点在图书馆门旁见我。Kim问：图书馆里面吗？我说：不是，在门外旁边。她又读了一遍消息，说：十点，图书馆门旁。我说对了。现在我们都知道时间和地点。",
    objectives: [
      [
        "Hẹn gặp với một giờ và một địa điểm rõ ràng.",
        "Arrange a meeting with a clear time and place.",
        "约定明确的见面时间和地点。",
      ],
      [
        "Nhắc lại thông tin để tránh hiểu nhầm.",
        "Repeat details to avoid misunderstanding.",
        "复述细节以避免误解。",
      ],
    ],
    points: [
      point(
        ["Giờ cùng địa điểm", "Time and place together", "同时说明时间和地点"],
        [
          "At ten cho biết giờ; by the library door cho biết địa điểm cạnh cửa thư viện.",
          "At ten gives the time; by the library door gives a location beside the entrance.",
          "At ten说明时间，by the library door说明在图书馆门旁。",
        ],
        [
          [
            "Meet me at ten by the library door.",
            "Gặp tôi lúc mười giờ cạnh cửa thư viện.",
            "十点在图书馆门旁见我。",
          ],
        ],
      ),
      point(
        ["Xác nhận thay vì đoán", "Confirm rather than guess", "确认而不猜测"],
        [
          "Nhắc lại cả giờ lẫn nơi hẹn; hỏi inside hay outside nếu chưa rõ.",
          "Repeat both the time and place; ask inside or outside if that is unclear.",
          "同时复述时间和地点，不清楚时问在里面还是外面。",
        ],
        [
          [
            "At ten, by the door outside?",
            "Lúc mười giờ, cạnh cửa phía ngoài phải không?",
            "十点，在外面的门旁，对吗？",
          ],
        ],
      ),
    ],
    vocabulary: [
      [
        "meet",
        "gặp; gặp nhau",
        "come together at a planned place or time",
        "见面",
      ],
      ["outside", "ở ngoài", "not inside a room or building", "外面"],
    ],
    questions: [
      {
        ...choice(
          "Listen. At what time do they plan to meet?",
          ["At ten", "At nine", "At nine fifteen", "At twelve"],
          0,
          "Both the message and Kim's confirmation say at ten.",
        ),
        skill: "listening",
      },
      choice(
        "Where should Kim wait?",
        [
          "By the library door outside",
          "At a table inside",
          "In the classroom",
          "At the shop",
        ],
        0,
        "The speaker corrects inside the library to by the door outside.",
      ),
      choice(
        "Why does Kim repeat the time and place?",
        [
          "To confirm the meeting details",
          "To buy a ticket",
          "To ask a price",
          "To describe a shirt",
        ],
        0,
        "Repeating both details helps the two learners check that they understand the same meeting.",
      ),
      typing(
        "Complete: Meet me ___ ten.",
        "at",
        "Use at before the specific time ten.",
      ),
    ],
    write: ["sentence", "Meet me at ten."],
    speak: [
      [
        "Mời Kim gặp lúc mười giờ cạnh cửa thư viện phía ngoài rồi xác nhận.",
        "Ask Kim to meet at ten outside by the library door, then confirm.",
        "请Kim十点在图书馆门外旁边见面，再确认信息。",
      ],
      "Meet me at ten by the library door. Outside, not inside. Yes, that is right.",
    ],
    sound: [
      "Meet me at ten.",
      ["miːt", "miː", "æt", "tɛn"],
      [
        "Phân biệt meet có /t/ cuối với me không có; giữ /n/ cuối ten.",
        "Distinguish meet with final /t/ from me without it; keep final /n/ in ten.",
        "区分meet的词尾/t/和没有/t/的me，ten保留词尾/n/。",
      ],
    ],
    review: [
      "Không nhìn tin nhắn, nhắc lại giờ và địa điểm hẹn của Kim.",
      "Without the message, repeat Kim's meeting time and place.",
      "不看消息，复述与Kim见面的时间和地点。",
    ],
  },
  {
    title: [
      "Giới thiệu bản thân và nhờ giúp",
      "An introduction and a request",
      "自我介绍并提出请求",
    ],
    text: "I am at the bus station before my first English class. I say to the ticket seller, Hello. My name is Lan. I am a new student. Can I have a bus ticket to the school, please? The seller asks, One ticket? I say yes, one ticket. I thank the seller and find my bus.",
    vi: "Tôi đang ở bến xe buýt trước buổi học tiếng Anh đầu tiên. Tôi nói với người bán vé: Xin chào. Tên tôi là Lan. Tôi là học viên mới. Cho tôi mua một vé xe buýt đến trường được không? Người bán hỏi: Một vé phải không? Tôi nói đúng rồi, một vé. Tôi cảm ơn người bán rồi tìm xe buýt của mình.",
    zh: "第一次上英语课之前，我在公交车站。我对售票员说：你好，我叫Lan，是新学生。请给我一张去学校的公交车票，可以吗？售票员问：一张票吗？我说：对，一张。我向售票员道谢，然后去找公交车。",
    objectives: [
      [
        "Kết hợp lời chào, tên và một yêu cầu thực tế.",
        "Combine a greeting, a name and a practical request.",
        "结合问候、姓名和实际请求。",
      ],
      [
        "Xác nhận số lượng rồi kết thúc bằng lời cảm ơn.",
        "Confirm a quantity and finish by thanking the other person.",
        "确认数量后用感谢结束对话。",
      ],
    ],
    points: [
      point(
        [
          "Giới thiệu ngắn trước lời nhờ",
          "A short introduction before a request",
          "请求前简短介绍自己",
        ],
        [
          "Dùng My name is để nói tên và I am a new student để cho biết vai trò, rồi nêu việc cần giúp.",
          "Use My name is for your name and I am a new student for your role, then make the request.",
          "用My name is说姓名，用I am a new student说明身份，然后提出请求。",
        ],
        [
          [
            "My name is Lan. I am a new student.",
            "Tên tôi là Lan. Tôi là học viên mới.",
            "我叫Lan，是新学生。",
          ],
        ],
      ),
      point(
        [
          "Yêu cầu rõ món và nơi đến",
          "Name the item and destination",
          "说清物品和目的地",
        ],
        [
          "A bus ticket là món cần mua; to the school cho biết nơi đến. Xác nhận one ticket khi người bán hỏi.",
          "A bus ticket names the item; to the school gives the destination. Confirm one ticket when asked.",
          "A bus ticket说明要买的物品，to the school说明目的地，对方询问时确认one ticket。",
        ],
        [
          [
            "Can I have a bus ticket to the school, please?",
            "Cho tôi mua một vé xe buýt đến trường được không?",
            "请给我一张去学校的公交车票，可以吗？",
          ],
        ],
      ),
    ],
    vocabulary: [
      ["ticket", "vé", "a pass that lets you travel or enter", "票"],
      ["school", "trường học", "a place where people learn", "学校"],
    ],
    questions: [
      {
        ...choice(
          "Listen. What does Lan ask for?",
          [
            "Two notebooks",
            "A blue bag",
            "One bus ticket to the school",
            "A cup of water",
          ],
          2,
          "Lan asks for a bus ticket to the school and confirms one ticket.",
        ),
        skill: "listening",
      },
      choice(
        "Why does Lan say she is a new student?",
        [
          "To describe the weather",
          "To give a price",
          "To introduce her situation before asking",
          "To cancel the bus",
        ],
        2,
        "The short introduction gives context before the practical request.",
      ),
      choice(
        "What does Lan do after confirming the ticket?",
        [
          "She asks for three tickets",
          "She closes the classroom door",
          "She thanks the seller and finds the bus",
          "She changes her name",
        ],
        2,
        "The final sentence says she thanks the seller and finds her bus.",
      ),
      typing(
        "Complete: My ___ is Lan.",
        "name",
        "My name is is the introduction pattern used before the request.",
      ),
    ],
    write: ["sentence", "My name is Lan."],
    speak: [
      [
        "Chào, giới thiệu bạn là Lan, xin một vé đến trường rồi cảm ơn.",
        "Greet the seller, introduce yourself as Lan, ask for one ticket to the school and say thanks.",
        "向售票员问好，自我介绍叫Lan，买一张去学校的票并道谢。",
      ],
      "Hello. My name is Lan. Can I have one bus ticket to the school, please? Thank you.",
    ],
    sound: [
      "I need a bus ticket.",
      ["aɪ", "niːd", "ə", "bʌs", "ˈtɪkɪt"],
      [
        "Nhấn âm đầu của ticket; a thường đọc nhẹ /ə/ trong câu.",
        "Stress the first syllable of ticket; a is usually weak /ə/ in the sentence.",
        "ticket重读第一音节，句中的a通常弱读/ə/。",
      ],
    ],
    review: [
      "Không nhìn mẫu, kết hợp một lời giới thiệu, một yêu cầu và lời cảm ơn.",
      "Without the model, combine an introduction, a request and thanks.",
      "不看范例，把自我介绍、请求和感谢连起来说。",
    ],
  },
];

export const foundationExpansionLessons: ContentLesson[] = drafts.map(
  (draft, index) => {
    const position = index + 5,
      id = `en-everyday-${String(position).padStart(2, "0")}`;
    const [sound, ipa, guide] = draft.sound;
    const spans = phoneticSpans(sound, "ipa");
    if (spans.length !== ipa.length)
      throw new Error(`${id}: phonetics do not align`);
    const lesson = buildLesson("A1", position, {
      title: draft.title,
      text: draft.text,
      translation: [draft.vi, draft.zh],
      explanation: [
        draft.points[0]!.explanation.vi!,
        draft.points[0]!.explanation.en!,
        draft.points[0]!.explanation.zh!,
      ],
      objectives: draft.objectives,
      points: draft.points,
      vocabulary: draft.vocabulary,
      questions: draft.questions,
      pronunciation: [[sound, ...guide]],
      tasks: [
        writingTask("writing", draft.write[0], draft.write[1], "en"),
        task(
          "speaking",
          draft.speak[0],
          draft.speak[1],
          [5, 40],
          speakingRubric,
        ),
      ],
      review: [draft.review],
      minutes: 15,
    });
    return {
      ...lesson,
      id,
      courseId: "en-everyday",
      provenance: {
        kind: "AI-SYNTHESIZED",
        revision: "p07-foundation-author-check-1",
        reviewedLocales: ["vi", "en", "zh"],
      },
      questions: lesson.questions.map((q, i) => ({
        ...q,
        id: `${id}-q${i + 1}`,
      })),
      unit: {
        ...lesson.unit!,
        band: "Foundation",
        tasks: lesson.unit!.tasks.map((t) => ({ ...t, id: `${id}-${t.kind}` })),
        pronunciation: lesson.unit!.pronunciation.map((p) => ({
          ...p,
          annotations: spans.map((span, i) => ({
            ...span,
            notation: "ipa" as const,
            value: ipa[i]!,
            sourceRevision: phoneticSourceRevision(sound),
          })),
        })),
      },
    };
  },
);
