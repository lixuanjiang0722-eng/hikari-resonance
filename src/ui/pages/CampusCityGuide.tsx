import "./CampusCityGuide.css";

const districts = [
  "琴川学艺带", "栀心中央区", "镜庭创意区", "北岚科教带",
  "汀原医学生活区", "花穗田园研究区", "澄湾旧城与滨水区",
];

const universities = [
  "圣栀音乐学院", "镜庭传媒大学", "琴川美术与设计学院",
  "北岚工程大学", "北岚信息科技大学", "汀原医科大学",
  "花穗农业与生命科学大学", "栀心综合大学", "澄湾外国语大学",
  "圣栀商业与经济学院", "城南体育学院", "栀心师范与教育大学",
];

export function CampusCityGuide() {
  return (
    <details className="game-play-menu campus-city-guide">
      <summary>圣栀市导览</summary>
      <p className="campus-city-guide-access">本测试版可步行探索圣栀音乐学院。其他院校和市区暂未开放。</p>
      <p>圣栀市是一座现代东亚风格的架空大学城。校园与商街、居民区和公共文化场所相连。白川光的家乡汐见市是附近另一座沿海城市。</p>
      <div className="campus-city-guide-places">
        <div>
          <h3>七个城区</h3>
          <ul aria-label="七个城区">
            {districts.map(district => <li key={district}>{district}</li>)}
          </ul>
        </div>
        <div>
          <h3>十二所高校</h3>
          <ul aria-label="十二所高校">
            {universities.map(university => <li key={university}>{university}</li>)}
          </ul>
        </div>
      </div>
      <p>城里可步行、乘公交或轨道交通，必要时也可打车。跨区通勤需要计入行程时间与费用。</p>
    </details>
  );
}
