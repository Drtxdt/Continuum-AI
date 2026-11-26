// Self-contained rational Pratt parser, also embedded into downloaded calculators.
// Exact integers and terminating decimals; repeating fractions use 40 decimal places.
export function calculate(source) {
  const s=String(source).replace(/[×x]/g,'*').replace(/÷/g,'/').replace(/－/g,'-').replace(/（/g,'(').replace(/）/g,')').replace(/\s+/g,'');
  if(s.length>500)throw Error('表达式过长');
  const tokens=s.match(/(?:\d*\.\d+|\d+\.?\d*)(?:e[+-]?\d+)?|\*\*|[+*/%()^-]/gi)||[];
  if(tokens.join('')!==s||!tokens.length)throw Error('请使用数字和算术运算符');
  const abs=n=>n<0n?-n:n;
  function norm(n,d=1n){if(!d)throw Error('不能除以零');if(d<0n){n=-n;d=-d;}let a=abs(n),b=d;while(b){[a,b]=[b,a%b];}const r=[n/(a||1n),d/(a||1n)];if(r.some(v=>String(abs(v)).length>1500))throw Error('结果超出 1500 位精度范围');return r;}
  function number(t){const [mantissa,exponent='0']=t.toLowerCase().split('e'),e=Number(exponent);if(Math.abs(e)>1000)throw Error('指数超出范围');const parts=mantissa.split('.'),places=(parts[1]||'').length-e,n=BigInt(parts.join(''));return places>=0?norm(n,10n**BigInt(places)):norm(n*10n**BigInt(-places));}
  let pos=0,depth=0;
  function expr(min=0){if(++depth>64)throw Error('表达式嵌套过深');let token=tokens[pos++],left;
    if(token==='+'||token==='-'){left=expr(25);if(token==='-')left=[-left[0],left[1]];}
    else if(token==='('){left=expr();if(tokens[pos++]!==')')throw Error('括号不匹配');}
    else if(token!==undefined&&/^\d|^\.\d/.test(token))left=number(token);else throw Error('表达式不完整');
    while(pos<tokens.length){const op=tokens[pos],bp={'+':10,'-':10,'*':20,'/':20,'%':20,'^':30,'**':30}[op];if(bp===undefined||bp<min)break;pos++;const right=expr(bp+(bp===30?0:1));const[a,b]=left,[c,d]=right;
      if((op==='/'||op==='%')&&c===0n)throw Error('不能除以零');
      if(op==='+')left=norm(a*d+c*b,b*d);else if(op==='-')left=norm(a*d-c*b,b*d);else if(op==='*')left=norm(a*c,b*d);else if(op==='/')left=norm(a*d,b*c);else if(op==='%')left=norm(a*d-(a*d/(b*c))*b*c,b*d);else{if(d!==1n||abs(c)>1000n)throw Error('指数超出范围：幂运算仅支持 -1000 到 1000 的整数指数');left=c<0n?norm(b**(-c),a**(-c)):norm(a**c,b**c);}}
    depth--;return left;
  }
  const[n,d]=expr();if(pos!==tokens.length)throw Error('表达式不完整');
  if(d===1n)return abs(n)<=BigInt(Number.MAX_SAFE_INTEGER)?Number(n):String(n);
  let remainder=abs(n)%d,out=String(abs(n)/d),fraction='';for(let i=0;i<40&&remainder;i++){remainder*=10n;fraction+=String(remainder/d);remainder%=d;}out=(n<0n?'-':'')+out+(fraction?'.'+fraction.replace(/0+$/,''):'');
  const value=Number(out);return Number.isFinite(value)&&String(value)===out?value:out;
}
export function convert(value,from,to){const units={m:['length',1],km:['length',1000],cm:['length',.01],mm:['length',.001],mile:['length',1609.344],ft:['length',.3048],in:['length',.0254],kg:['mass',1],g:['mass',.001],lb:['mass',.45359237],s:['time',1],min:['time',60],h:['time',3600],day:['time',86400],l:['volume',1],ml:['volume',.001]};if(from==='c'&&to==='f')return Number(calculate(`${value}*1.8+32`));if(from==='f'&&to==='c')return Number(calculate(`(${value}-32)/1.8`));if(!units[from]||!units[to]||units[from][0]!==units[to][0])throw Error('这两个单位不能直接换算');return calculate(`${value}*${units[from][1]}/${units[to][1]}`);}
