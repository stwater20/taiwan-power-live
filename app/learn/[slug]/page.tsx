import { notFound } from "next/navigation";
import { Calculator } from "../../calculator";
import { lessons, lessonPath, origin, siteName } from "../../lessons.mjs";
import { StationBrand, fmt, renewableOutput, renewables } from "../../power-ui";
import { JsonLd, metadataFor, publisher, taiwan } from "../../seo";
import data from "../../../public/data/power.json";

type Props = { params: Promise<{slug:string}> };
const nf = (value:number) => fmt(value, "萬瓩");
const published = (time:string) => time.slice(0,10).replaceAll("-", "/") + " " + time.slice(11,16);

export function generateStaticParams() {
  return lessons.map(({slug}) => ({ slug }));
}
export const dynamicParams = false;

function lessonFor(slug:string) {
  const lesson = lessons.find(item => item.slug === slug);
  if (!lesson) notFound();
  return lesson;
}

export async function generateMetadata({params}:Props) {
  const {slug} = await params;
  const {headline,description} = lessonFor(slug);
  return metadataFor(lessonPath(slug), headline, description);
}

function asOf(slug: string) {
  if (slug === "electricity") return null;
  if (slug === "regions") return data.regions[0].time;
  if (slug === "reserve") return data.publishedAt;
  return data.generationUpdatedAt;
}

function LessonText({slug}: {slug:string}) {
  if (slug === "reserve") return <>
    <p>先想像晚餐時間，家家戶戶同時開冷氣、電鍋和電磁爐。電力調度要考慮的是，用電來到高峰時，還有多少機組出力可以支援突增的需求。</p>
    <h2>用這次的尖峰預估算一遍</h2>
    <p>台電預估尖峰時段為 {data.peakHours}。從預估供電能力減掉預估尖峰用電，剩下的差額就是備轉容量。用這個差額除以尖峰用電，再乘上 100%，得到備轉容量率。</p>
    <div className="experiment">
      <p>供電能力 − 尖峰用電（萬瓩）</p>
      <strong>{nf(data.forecastMaxSupply)} − {nf(data.forecastPeakLoad)} ≈ {nf(data.forecastReserveCapacity)}</strong>
      <p>備轉容量 ÷ 尖峰用電 × 100%</p>
      <strong>{nf(data.forecastReserveCapacity)} ÷ {nf(data.forecastPeakLoad)} ≈ {data.forecastReserveRate.toFixed(2)}%</strong>
      <p>以台電公布的容量率為準，顯示數字經四捨五入，試算可能略有差異。</p>
    </div>
    <h2>為什麼不能拿 100% 減掉供電使用率？</h2>
    <p>供電使用率看的是當下用電占當時供電能力的比例。備轉容量率用的是尖峰時段的估計，而且分母是尖峰用電。兩者比較的時間和基準都不一樣。</p>
    <h2>供電燈號和備用容量率有何不同？</h2>
    <p>首頁採用台電公布的當日尖峰供電燈號。綠、黃、橘、紅、黑依序表示供電充裕、供電吃緊、供電警戒、限電警戒和限電準備。這是系統層級的供電預估，無法用來判定某條街是否停電。</p>
    <p>只差一個字的「備用容量率」則著眼於年度電源規劃，考慮一年中的用電高峰，不能直接當作今天的備轉容量率。</p>
  </>;
  if (slug === "electricity") return <>
    <p>一度電就是 1 千瓦小時（kWh）。同樣一度電，平均功率 50 瓦的電風扇可以吹 20 小時，1,200 瓦的吹風機只能開 50 分鐘。</p>
    <Calculator />
    <h2>吹頭髮十分鐘，怎麼算出度數？</h2>
    <p>先把瓦數除以 1,000 算出千瓦，再把分鐘除以 60 算出小時。1,200 瓦的吹風機開 10 分鐘，耗電量就是 1.2 ×（10 ÷ 60）＝ 0.2 度。每天一次，30 天約用 6 度電。</p>
    <h2>首頁的萬瓩可以換成幾度電？</h2>
    <p>1 瓩就是 1 千瓦（kW），1 萬瓩等於 10 MW。這些單位描述電力使用的快慢，像車速表上的時速。要知道走了多遠，還得知道開了多久。</p>
    <p>假設用電量維持 1 萬瓩，經過 30 分鐘就用了 5,000 度電。台灣的用電量整天都在變，不能拿單一瞬間的讀值乘上 24 小時當成整天總用電。</p>
  </>;
  if (slug === "regions") {
    const regions = [...data.regions].sort((a,b) => b.consumption - a.consumption);
    const top = regions[0];
    const importer = regions.find(r => r.balance < 0);
    return <>
      <p>這次觀測中，{top.name}用電量最高，為 {nf(top.consumption)} 萬瓩。這是該時段各區的電力需求，並非每戶用電排名，也不能從中推算每個縣市的耗電量。</p>
      <table>
        <caption>台灣區域供需比較（萬瓩）</caption>
        <thead><tr><th>區域</th><th>用電量</th><th>發電量</th><th>差額</th></tr></thead>
        <tbody>{regions.map(r => <tr key={r.name}>
          <th scope="row">{r.name}</th><td>{nf(r.consumption)}</td><td>{nf(r.generation)}</td><td>{nf(r.balance)}</td>
        </tr>)}</tbody>
      </table>
      <h2>用電比發電多，為什麼電燈還會亮？</h2>
      <p>{importer && <>例如{importer.name}這個時段的發電量比用電量少 {nf(-importer.balance)} 萬瓩。</>}台灣電網跨區連接，電力可以經輸電線路送到其他地區。某區的發電減用電為負，表示需要區外電力支援，光看這個差額無法判斷會不會停電。</p>
      <h2>台電怎麼分出北部、中部、南部與東部？</h2>
      <p>發電量原則上按電廠位置分區，再依區域間的電力流動調整出各區用電量。這份資料的最小範圍是電力區域，例如北部讀值涵蓋整個北部供電區，並不等於台北市的用電量。</p>
    </>;
  }
  if (slug === "renewables") {
    const green = renewableOutput(data);
    return <>
      <p>這次觀測的再生能源出力為 {nf(green/10)} 萬瓩，占本站統計的總發電量 {nf(data.totalGenerationMw/10)} 萬瓩的 {(green/data.totalGenerationMw*100).toFixed(1)}%。這個比例描述的是當下，不能當成年平均。</p>
      <table>
        <caption>再生能源即時發電量</caption>
        <thead><tr><th>發電來源</th><th>出力（萬瓩）</th><th>占總發電量</th></tr></thead>
        <tbody>{data.generation.filter(g => renewables.includes(g.key)).map(g => <tr key={g.key}>
          <th scope="row">{g.label}</th><td>{nf(g.mw/10)}</td><td>{g.share.toFixed(1)}%</td>
        </tr>)}</tbody>
      </table>
      <h2>太陽下山後，占比怎麼變？</h2>
      <p>沒有日照時，太陽光電出力會降到接近零。風力會隨風況變化，慣常水力也受水量與調度影響。即使風力發電維持不變，只要其他機組多發電、總發電量變大，風力占比就會下降。</p>
      <h2>裝置容量大，就一定發得多嗎？</h2>
      <p>裝置容量描述機組的額定功率，實際出力還要看天氣、機組可用狀態和調度。若要比較整年發了多少電，應比較全年累積的度數，而非某一刻的功率。</p>
      <p>本站把太陽能、風力、慣常水力與其他再生能源相加，除以各類機組總出力。抽蓄水力放電另列在儲能項下，因為抽水用的電可能來自不同電源。</p>
    </>;
  }
  const {chargingMw,outputMw} = data.storage;
  return <>
    <p>日月潭是明潭抽蓄水力發電的上池，位置較低的明潭水庫是下池。把水抽上山時消耗電力，把水留在高處就儲存了位能；需要發電時，再讓水往下流，帶動水輪發電機。</p>
    <div className="experiment">
      <h2>台灣儲能現在在做什麼？</h2>
      <p>電池和抽蓄水力合計充電 {nf(chargingMw/10)} 萬瓩、放電 {nf(outputMw/10)} 萬瓩。</p>
      <strong>{chargingMw === outputMw ? "充放電相抵" : chargingMw > outputMw ? "淨充電" : "淨放電"} {nf(Math.abs(outputMw-chargingMw)/10)} 萬瓩</strong>
      <p>不同設備可能同時充電或放電，因此要用兩者的差額判讀整體方向。</p>
    </div>
    <h2>為什麼先用電抽水，再放水發電？</h2>
    <p>抽水、發電過程會有能量損失，無法憑空多出電。好處在於時間可以調整：用電需求低或電力較充裕時先抽水，尖峰再發電，讓不同時段的供需更接近。</p>
    <h2>看到放電功率，就知道能撐幾小時嗎？</h2>
    <p>電池用化學反應儲能，抽蓄水力靠水位差。兩者都要知道剩餘可用電量才能估算時數。例如還有 100 MWh 的可用電量，若以 25 MW 持續輸出，理想狀態下能供應 4 小時。台電這份即時機組資料沒有剩餘電量。</p>
  </>;
}

export default async function LessonPage({params}:Props) {
  const {slug} = await params;
  const lesson = lessonFor(slug);
  const [question, subtitle] = lesson.headline.split("？");
  const url = origin + lessonPath(slug);
  const updated = asOf(slug);
  return <>
    <JsonLd items={[
      { "@type":"Article", headline: lesson.headline, url, mainEntityOfPage: url,
        author: publisher, publisher, description: lesson.description, inLanguage: "zh-Hant-TW",
        spatialCoverage: taiwan, dateModified: updated ?? undefined, image: origin + "/coast.webp" },
      { "@type":"BreadcrumbList", itemListElement: [
        { "@type":"ListItem", position:1, name:siteName, item:origin + "/" },
        { "@type":"ListItem", position:2, name:lesson.title, item:url },
      ] },
    ]} />
    <header className="mast">
      <div className="wrap header-inner lesson-head">
        <StationBrand /><a href="/#learn">所有電力知識</a>
      </div>
    </header>
    <main className="wrap lesson-layout">
      <article className="lesson">
        <h1>{question}？<span>{subtitle}</span></h1>
        {updated && <p className="updated">台電更新　<time dateTime={updated}>{published(updated)}</time>（台灣）</p>}
        <LessonText slug={slug} />
        <a className="back-chart" href={"/#" + lesson.section}>{lesson.back}</a>
        <h2>參考資料</h2>
        <ul>{lesson.refs.map(([text,href]) => <li key={href}><a href={href}>{text}</a></li>)}</ul>
      </article>
      <aside aria-label="電力教室延伸閱讀">
        <h2>延伸閱讀</h2>
        {lessons.filter(l => l.slug !== slug).map(l => <a key={l.slug} href={lessonPath(l.slug)}>{l.title}</a>)}
      </aside>
    </main>
  </>;
}
