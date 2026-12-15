// 每個單位對應一個基準量。溫度另有偏移值。
const units={
 長度:{'公釐 mm':.001,'公分 cm':.01,'公尺 m':1,'公里 km':1000,'英吋 in':.0254,'英呎 ft':.3048,'碼 yd':.9144,'英里 mi':1609.344,台尺:10/33,台寸:1/33},
 面積:{'平方公尺 m²':1,坪:400/121,'平方公釐 mm²':1e-6,'平方公分 cm²':.0001,'公頃 ha':1e4,'平方公里 km²':1e6,'平方英呎 ft²':.09290304,'平方英吋 in²':.00064516,'英畝 acre':4046.8564224},
 體積:{'毫升 mL':.001,'公升 L':1,'立方公分 cm³':.001,'立方公尺 m³':1000,'立方英呎 ft³':28.316846592,'美制液量盎司 fl oz':.0295735295625,'美制加侖 gal':3.785411784,'美制杯 cup':.2365882365,'美制茶匙 tsp':.00492892159375,'美制湯匙 tbsp':.01478676478125},
 重量:{'公斤 kg':1,'公克 g':.001,'毫克 mg':1e-6,'公噸 t':1000,台斤:.6,台兩:.0375,'磅 lb':.45359237,'盎司 oz':.028349523125},
 溫度:{'攝氏 °C':1,'華氏 °F':5/9,'克耳文 K':1},
 熱量:{'大卡 kcal':1,'千焦耳 kJ':1/4.184,'小卡 cal':.001,'焦耳 J':1/4184}
}
const offset={'華氏 °F':32,'克耳文 K':273.15}
const convert=(g,u,v,t)=>(v-(offset[u]||0))*units[g][u]/units[g][t]+(offset[t]||0)

// 僅解析數字、括號及四則運算
function calc(raw){
 let s=raw.normalize('NFKC').replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-').trim()
 if(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s))s=s.replaceAll(',','')
 if(s.length>200)throw Error()
 let i=0
 function take(c){while(s[i]===' ')i++;if(s[i]===c){i++;return true}}
 function value(){
  if(take('-'))return -value()
  if(take('+'))return value()
  let n
  if(take('(')){n=sum();if(!take(')'))throw Error()}
  else{const m=s.slice(i).match(/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i);if(!m)throw Error();n=Number(m[0]);i+=m[0].length}
  return take('%')?n/100:n
 }
 function product(){let a=value();while(true){if(take('*'))a*=value();else if(take('/'))a/=value();else return a}}
 function sum(){let a=product();while(true){if(take('+'))a+=product();else if(take('-'))a-=product();else return a}}
 const n=sum();if(i!==s.length||!Number.isFinite(n))throw Error();return n
}
const extra={
 '英呎＋英吋':['英呎','英吋'],
 '實際攝取熱量':['標示熱量','標示基準 g','吃了幾 g'],
 '矩形面積':['長 m','寬 m'],
 '比例尺':['比例 1 比','圖上 mm','實際 m'],
 '坡度':['坡度 %','角度 °','高寬 1 比'],
 '直角三角形':['底 m','高 m']
}
