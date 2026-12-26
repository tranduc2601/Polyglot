import type { ContentLesson } from "../content-types.js";

const renditions: [string, string][] = [
  [
    "Cô giáo: Chào em, cô họ Lý. Em tên gì? An: Em tên An. Cô giáo: Em nghe nhé: 妈 (mā, mẹ), 麻 (má, cây gai), 马 (mǎ, ngựa), 骂 (mà, mắng). Âm thanh có giống nhau không? An: Không giống nhau. Cô giáo: Đúng, thanh điệu rất quan trọng. Em nói lại một lần nhé: 你好 (xin chào). An: Chào cô Lý. Cô giáo: Tốt lắm. Bây giờ nghe ‘妈妈’ (māma, mẹ); âm thứ hai nhẹ hơn một chút. An: 妈妈. Cô giáo: Cảm ơn em, hẹn lần sau. An: Tạm biệt!",
    "Teacher: Hello, my surname is Li. What is your name? An: My name is An. Teacher: Listen: 妈 (mā, mother), 麻 (má, hemp), 马 (mǎ, horse), 骂 (mà, scold). Do they sound the same? An: No, they are different. Teacher: Correct, tones are very important. Please say it once more: 你好 (hello). An: Hello, Teacher Li. Teacher: Very good. Now listen to ‘妈妈’ (māma, mother); the second syllable is a little lighter. An: 妈妈. Teacher: Thank you. See you next time. An: Goodbye!",
  ],
  [
    "An: Thưa cô, đây là chữ gì? Cô giáo: Đây là ‘人’, có hai nét. An: Còn ‘口’ thì sao ạ? Cô giáo: Có ba nét: viết bên trái trước, rồi viết phía trên liền với bên phải, cuối cùng viết phía dưới. An: ‘日’ và ‘目’ có giống nhau không? Cô giáo: Không giống nhau, các nét ngang bên trong khác nhau. An: Chữ này có 口, chữ kia có 木. Cô giáo: Đúng. Bộ thủ giúp em tra chữ, nhưng không nhất thiết cho em biết toàn bộ nghĩa của chữ. An: Em xem trước, rồi viết.",
    "An: Teacher, what character is this? Teacher: This is ‘人’; it has two strokes. An: What about ‘口’? Teacher: It has three strokes. Write the left side first, then the top joined to the right side, and finally the bottom. An: Are ‘日’ and ‘目’ the same? Teacher: No, their internal horizontal strokes differ. An: This character has 口, and that one has 木. Teacher: Correct. Radicals help you look up characters, but do not necessarily tell you the whole character's meaning. An: I will look first, then write.",
  ],
  [
    "An: Xin chào, tôi là người Việt Nam và cũng là học viên mới. Bạn là giáo viên à? Lâm: Tôi không phải giáo viên, tôi là học viên. Tôi tên Lâm Nguyệt, là người Trung Quốc. An: Bạn là bạn cùng lớp của tôi à? Lâm: Đúng, chúng ta đều là học viên của cô Lý. An: Bạn học tiếng Anh à? Lâm: Tôi học tiếng Anh và cũng học tiếng Trung. An: Tốt quá, tôi học tiếng Trung. Lâm: Đây là bạn của tôi, cô ấy tên Tiểu Vũ. Cô ấy cũng là học viên. An: Chào Tiểu Vũ, rất vui được làm quen với bạn.",
    "An: Hello. I am Vietnamese and also a new student. Are you a teacher? Lin: I am not a teacher; I am a student. My name is Lin Yue, and I am Chinese. An: Are you my classmate? Lin: Yes, we are both Teacher Li's students. An: Do you study English? Lin: I study English and also Chinese. An: Great, I study Chinese. Lin: This is my friend. Her name is Xiaoyu, and she is also a student. An: Hello, Xiaoyu. It is very nice to meet you.",
  ],
  [
    "Lâm: An, đây là ảnh của bạn à? An: Đúng, đây là gia đình tôi. Bên trái là mẹ tôi, bên phải là bố tôi. Lâm: Đứa trẻ này là ai? An: Đó là em trai tôi. Sách của em ấy ở trên bàn. Lâm: Còn chị gái bạn thì sao? An: Tôi không có chị gái, chỉ có một em trai. Lâm: Đây là điện thoại của ai? An: Của mẹ tôi, không phải của tôi. Điện thoại của mẹ màu trắng. Lâm: Mèo nhà bạn dễ thương quá. An: Cảm ơn, nó tên Tiểu Bạch.",
    "Lin: An, is this your photograph? An: Yes. This is my family. My mother is on the left and my father on the right. Lin: Who is this child? An: He is my younger brother. His book is on the table. Lin: What about your older sister? An: I do not have an older sister, only one younger brother. Lin: Whose phone is this? An: It is my mother's, not mine. Her phone is white. Lin: Your cat is very cute. An: Thank you. Its name is Xiaobai.",
  ],
  [
    "Lâm: Hôm nay là ngày mấy, tháng mấy? An: Ngày 3 tháng 10, thứ bảy. Lâm: Ngày mai bạn có lớp không? An: Có, tôi có lớp tiếng Trung lúc chín giờ sáng. Lâm: Còn buổi chiều? An: Tôi gặp bạn lúc hai giờ. Lâm: Có mấy người bạn đến? An: Hai người. Chúng tôi đi thư viện lúc ba giờ, về nhà lúc năm giờ. Lâm: Số điện thoại của bạn là bao nhiêu? An: Là một, ba, tám, không, hai, sáu, năm, bảy, chín, bốn, không (13802657940). Lâm: Để tôi ghi lại; hẹn ngày mai nhé!",
    "Lin: What month and day is it today? An: October third, Saturday. Lin: Do you have class tomorrow? An: Yes, I have Chinese class at nine in the morning. Lin: What about the afternoon? An: I meet friends at two. Lin: How many friends are coming? An: Two. We go to the library at three and return home at five. Lin: What is your phone number? An: It is one, three, eight, zero, two, six, five, seven, nine, four, zero (13802657940). Lin: Let me write that down. See you tomorrow!",
  ],
  [
    "An: Thư viện ở đâu? Lâm: Ở trong trường, bên cạnh nhà ăn. An: Trường có hiệu sách không? Lâm: Có, hiệu sách ở đối diện thư viện. An: Sách của tôi ở đâu? Lâm: Trên bàn, bên dưới điện thoại. An: Dưới bàn có sách không? Lâm: Không, chỉ có một chiếc túi. An: Cảm ơn. Lâm: Không có gì. Bạn sống ở đâu? An: Tôi sống gần trường; ở nhà có một chiếc bàn và hai chiếc ghế.",
    "An: Where is the library? Lin: Inside the school, beside the dining hall. An: Does the school have a bookshop? Lin: Yes. The bookshop is opposite the library. An: Where is my book? Lin: On the table, underneath the phone. An: Are there books under the table? Lin: No, there is only a bag. An: Thank you. Lin: You are welcome. Where do you live? An: I live near the school. At home there is a table and two chairs.",
  ],
  [
    "Lâm: Hôm nay bạn có đi đến trường không? An: Không đi, hôm nay không có lớp. Lâm: Hôm qua bạn có đi không? An: Không, hôm qua tôi cũng không đi. Lâm: Bạn muốn uống trà hay cà phê? An: Tôi uống trà, không uống cà phê. Lâm: Vì sao? An: Buổi tối uống cà phê thì tôi ngủ không ngon. Lâm: Bạn học lúc nào? An: Lúc bảy giờ tối. Lâm: Ai học cùng bạn? An: Bạn của tôi. Bạn ấy sống gần đây; chúng tôi đọc sách cùng nhau.",
    "Lin: Are you going to school today? An: No, there is no class today. Lin: Did you go yesterday? An: No, I did not go yesterday either. Lin: Would you like tea or coffee? An: Tea, not coffee. Lin: Why? An: If I drink coffee in the evening, I do not sleep well. Lin: When do you study? An: At seven in the evening. Lin: Who studies with you? An: My friend. He lives nearby, and we read together.",
  ],
  [
    "Nhân viên: Xin chào, bạn muốn ăn gì? An: Tôi muốn một bát mì và một cốc nước. Lâm: Tôi muốn hai phần cơm, thêm một đĩa rau xanh. Nhân viên: Bạn muốn mì cay không? An: Không cay nhé. Lâm: Tôi cũng không ăn cay. Nhân viên: Được, tổng cộng ba mươi tám tệ. An: Cốc nước này bao nhiêu tiền? Nhân viên: Nước miễn phí. Lâm: Cảm ơn. An: Cho tôi hỏi, có thể thanh toán bằng điện thoại không? Nhân viên: Có, bạn quét ở đây nhé.",
    "Server: Hello. What would you like to eat? An: I would like a bowl of noodles and a cup of water. Lin: I would like two portions of rice and a plate of green vegetables. Server: Would you like spicy noodles? An: Not spicy, please. Lin: I do not eat spicy food either. Server: All right, the total is thirty-eight yuan. An: How much is this cup of water? Server: Water is free. Lin: Thank you. An: Excuse me, can I pay by phone? Server: Yes, please scan here.",
  ],
  [
    "An: Cho tôi hỏi, đi đến trạm như thế nào? Người qua đường: Từ đây cứ đi thẳng về phía trước, đến cổng đỏ thì rẽ trái. An: Trạm ở bên trái à? Người qua đường: Không. Sau khi rẽ trái, đi thêm năm phút; trạm ở bên phải, đối diện ngân hàng. An: Tôi có thể đi xe buýt đến đó không? Người qua đường: Có, nhưng đi bộ cũng rất gần. An: Cảm ơn, bạn nói lại một lần nhé: đi thẳng trước, rồi rẽ trái, đúng không? Người qua đường: Đúng.",
    "An: Excuse me, how do I get to the station? Passerby: From here, keep going straight ahead. Turn left at the red gate. An: Is the station on the left? Passerby: No. After turning left, walk for another five minutes. The station is on the right, opposite the bank. An: Can I take a bus there? Passerby: Yes, but it is also a short walk. An: Thank you. Please say it once more: first go straight ahead, then turn left, correct? Passerby: Correct.",
  ],
  [
    "An: Mỗi ngày tôi dậy lúc bảy giờ, uống nước trước rồi ăn sáng. Tám giờ tôi đi đến trường, buổi sáng học tiếng Trung. Lâm: Buổi trưa bạn ăn ở đâu? An: Ở nhà ăn, thường ăn cùng hai bạn cùng lớp. Lâm: Buổi chiều bạn làm gì? An: Ba giờ tôi đến thư viện đọc sách, năm giờ về nhà. Buổi tối có lúc tôi viết chữ Hán, có lúc nghe bản ghi âm. Lâm: Cuối tuần cũng như vậy à? An: Không, cuối tuần tôi không đi đến trường. Tôi đi công viên với bạn, hoặc nghỉ ở nhà.",
    "An: Every day I get up at seven, drink water first, then eat breakfast. I go to school at eight and study Chinese in the morning. Lin: Where do you have lunch? An: In the dining hall, often with two classmates. Lin: What do you do in the afternoon? An: I go to the library to read at three and return home at five. In the evening I sometimes write Chinese characters and sometimes listen to recordings. Lin: Is it the same on weekends? An: No, I do not go to school on weekends. I go to the park with friends or rest at home.",
  ],
];

export function withFullFoundationRendition(
  lesson: ContentLesson,
  index: number,
): ContentLesson {
  const [vi, en] = renditions[index]!;
  return {
    ...lesson,
    version: 2,
    unit: { ...lesson.unit!, readingTranslation: { vi, en, zh: lesson.text } },
  };
}
