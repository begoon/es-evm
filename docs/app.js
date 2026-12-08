var Vn=[[64," "],[74,"["],[75,"."],[76,"<"],[77,"("],[78,"+"],[79,"!"],[80,"&"],[90,"]"],[91,"¤"],[92,"*"],[93,")"],[94,";"],[95,"¬"],[96,"-"],[97,"/"],[106,"|"],[107,","],[108,"%"],[109,"_"],[110,">"],[111,"?"],[118,"ю"],[119,"а"],[120,"б"],[121,"`"],[122,":"],[123,"#"],[124,"@"],[125,"'"],[126,"="],[127,'"'],[128,"ц"],[129,"abcdefghi"],[138,"дефгхи"],[144,"й"],[145,"jklmnopqr"],[154,"клмноп"],[160,"я"],[161,"‾"],[162,"stuvwxyz"],[170,"рстужв"],[176,"ьызшэщчъЮАБЦДЕФГ"],[192,"{"],[193,"ABCDEFGHI"],[202,"ХИЙКЛМ"],[208,"}"],[209,"JKLMNOPQR"],[218,"НОПЯРС"],[224,"\\"],[226,"STUVWXYZ"],[234,"ТУЖВЬЫ"],[240,"0123456789"],[250,"ЗШЭЩЧ"]],Ne=Array(256).fill("");for(let[e,t]of Vn)[...t].forEach((s,n)=>{Ne[e+n]=s});var ke=new Map;Ne.forEach((e,t)=>{if(e)ke.set(e,t)});for(let[e,t]of[["Ъ","ъ"],["Ё","Е"],["ё","е"],["^","¬"],["~","‾"]])ke.set(e,ke.get(t));function le(e){return[...e].map((t)=>{let s=ke.get(t);if(s===void 0)throw Error(`character ${JSON.stringify(t)} has no ДКОИ code`);return s})}function Le(e,t="·"){let s="";for(let n=0;n<e.length;n++)s+=Ne[e[n]]||t;return s}function Bt(e){return[...e].map((t)=>ke.get(t)??111)}var It=(1n<<56n)-1n;function de(e){return{sign:Number(e>>63n&1n),exponent:Number(e>>56n&0x7fn),fraction:e&It}}function ve({sign:e,exponent:t,fraction:s}){return BigInt(e)<<63n|BigInt(t&127)<<56n|s&It}function Pt(e){let{sign:t,exponent:s,fraction:n}=de(e),r=Number(n)/72057594037927940*16**(s-64);return t?-r:r}function Ut(e,t){let s=/^([+-]?)(\d*)(?:\.(\d*))?(?:E([+-]?\d+))?$/i.exec(e.trim());if(!s||!(s[2]+(s[3]??"")))throw Error(`invalid floating-point constant ${e}`);let n=s[1]==="-"?1:0,r=(s[2]||"0")+(s[3]??""),d=Number(s[4]??0)-(s[3]?.length??0),o=BigInt(r),l=1n;if(d>=0)o*=10n**BigInt(d);else l=10n**BigInt(-d);if(o===0n)return n?1n<<63n:0n;let i=64;while(o>=l)l*=16n,i++;while(o*16n<l)o*=16n,i--;let a=t?56n:24n,u=o<<a,f=u/l;if(u%l*2n>=l)f++;if(f>>a)f>>=4n,i++;if(i>127||i<0)throw Error(`floating-point constant ${e} out of range`);return ve({sign:n,exponent:i,fraction:f<<56n-a})}var Hn={RR:"RR",RRm:"RR",RR1:"RR",RRi:"RR",RX:"RX",RXm:"RX",RS:"RS",RSs:"RS",SI:"SI",SI0:"SI",SS1:"SS",SS2:"SS"},Gn={RR:2,RX:4,RS:4,SI:4,SS:6},Wn=[],ge=new Map,Me=Array(256);function E(e,t,s,n,r,d,o){let l=Hn[s],i={mnemonic:e,opcode:t,shape:s,format:l,length:Gn[l],name:n,russian:r,cc:d,registers:o};Wn.push(i),ge.set(e,i),Me[t]=i}E("LR",24,"RR","Load","загрузка","");E("L",88,"RX","Load","загрузка","");E("LH",72,"RX","Load Halfword","загрузка полуслова","");E("LA",65,"RX","Load Address","загрузка адреса","");E("LTR",18,"RR","Load and Test","загрузка и проверка","0,1,2");E("LCR",19,"RR","Load Complement","загрузка дополнения","0,1,2,3");E("LPR",16,"RR","Load Positive","загрузка положительная","0,2,3");E("LNR",17,"RR","Load Negative","загрузка отрицательная","0,1");E("LM",152,"RS","Load Multiple","загрузка групповая","");E("ST",80,"RX","Store","запись в память","");E("STH",64,"RX","Store Halfword","запись в память полуслова","");E("STM",144,"RS","Store Multiple","запись в память групповая","");E("AR",26,"RR","Add","сложение","0,1,2,3");E("A",90,"RX","Add","сложение","0,1,2,3");E("AH",74,"RX","Add Halfword","сложение полуслова","0,1,2,3");E("ALR",30,"RR","Add Logical","сложение кодов","0,1,2,3");E("AL",94,"RX","Add Logical","сложение кодов","0,1,2,3");E("SR",27,"RR","Subtract","вычитание","0,1,2,3");E("S",91,"RX","Subtract","вычитание","0,1,2,3");E("SH",75,"RX","Subtract Halfword","вычитание полуслова","0,1,2,3");E("SLR",31,"RR","Subtract Logical","вычитание кодов","1,2,3");E("SL",95,"RX","Subtract Logical","вычитание кодов","1,2,3");E("MR",28,"RR","Multiply","умножение","");E("M",92,"RX","Multiply","умножение","");E("MH",76,"RX","Multiply Halfword","умножение полуслова","");E("DR",29,"RR","Divide","деление","");E("D",93,"RX","Divide","деление","");E("CR",25,"RR","Compare","сравнение","0,1,2");E("C",89,"RX","Compare","сравнение алгебраическое","0,1,2");E("CH",73,"RX","Compare Halfword","сравнение полуслова","0,1,2");E("CVB",79,"RX","Convert to Binary","преобразование в двоичную","");E("CVD",78,"RX","Convert to Decimal","преобразование в десятичную","");E("SLA",139,"RSs","Shift Left Single","сдвиг влево арифметический","0,1,2,3");E("SRA",138,"RSs","Shift Right Single","сдвиг вправо арифметический","0,1,2");E("SLDA",143,"RSs","Shift Left Double","сдвиг влево двойной арифметический","0,1,2,3");E("SRDA",142,"RSs","Shift Right Double","сдвиг вправо двойной арифметический","0,1,2");E("AP",250,"SS2","Add Decimal","сложение десятичное","0,1,2,3");E("SP",251,"SS2","Subtract Decimal","вычитание десятичное","0,1,2,3");E("ZAP",248,"SS2","Zero and Add","сложение с очисткой","0,1,2,3");E("CP",249,"SS2","Compare Decimal","сравнение десятичное","0,1,2");E("MP",252,"SS2","Multiply Decimal","умножение десятичное","");E("DP",253,"SS2","Divide Decimal","деление десятичное","");E("PACK",242,"SS2","Pack","упаковать","");E("UNPK",243,"SS2","Unpack","распаковать","");E("MVO",241,"SS2","Move with Offset","пересылка со сдвигом","");E("ED",222,"SS1","Edit","отредактировать","0,1,2");E("EDMK",223,"SS1","Edit and Mark","отредактировать и отметить","0,1,2");for(let[e,t,s,n]of[["D",96,"Long","длинное"],["E",112,"Short","короткое"]]){let r=t-64;E(`LP${e}R`,r,"RR",`Load Positive, ${s}`,`загрузка положительная, ${n}`,"0,2","F"),E(`LN${e}R`,r+1,"RR",`Load Negative, ${s}`,`загрузка отрицательная, ${n}`,"0,1","F"),E(`LT${e}R`,r+2,"RR",`Load and Test, ${s}`,`загрузка и проверка, ${n}`,"0,1,2","F"),E(`LC${e}R`,r+3,"RR",`Load Complement, ${s}`,`загрузка дополнения, ${n}`,"0,1,2","F"),E(`H${e}R`,r+4,"RR",`Halve, ${s}`,`пополам, ${n}`,"","F"),E(`L${e}R`,r+8,"RR",`Load, ${s}`,`загрузка, ${n}`,"","F"),E(`C${e}R`,r+9,"RR",`Compare, ${s}`,`сравнение, ${n}`,"0,1,2","F"),E(`A${e}R`,r+10,"RR",`Add Normalized, ${s}`,`сложение с нормализацией, ${n}`,"0,1,2,3","F"),E(`S${e}R`,r+11,"RR",`Subtract Normalized, ${s}`,`вычитание с нормализацией, ${n}`,"0,1,2,3","F"),E(`M${e}R`,r+12,"RR",`Multiply, ${s}`,`умножение, ${n}`,"","F"),E(`D${e}R`,r+13,"RR",`Divide, ${s}`,`деление, ${n}`,"","F");let d=e==="D"?"W":"U";E(`A${d}R`,r+14,"RR",`Add Unnormalized, ${s}`,`сложение без нормализации, ${n}`,"0,1,2,3","F"),E(`S${d}R`,r+15,"RR",`Subtract Unnormalized, ${s}`,`вычитание без нормализации, ${n}`,"0,1,2,3","F"),E(`ST${e}`,t,"RX",`Store, ${s}`,`запись в память, ${n}`,"","F"),E(`L${e}`,t+8,"RX",`Load, ${s}`,`загрузка, ${n}`,"","F"),E(`C${e}`,t+9,"RX",`Compare, ${s}`,`сравнение, ${n}`,"0,1,2","F"),E(`A${e}`,t+10,"RX",`Add Normalized, ${s}`,`сложение с нормализацией, ${n}`,"0,1,2,3","F"),E(`S${e}`,t+11,"RX",`Subtract Normalized, ${s}`,`вычитание с нормализацией, ${n}`,"0,1,2,3","F"),E(`M${e}`,t+12,"RX",`Multiply, ${s}`,`умножение, ${n}`,"","F"),E(`D${e}`,t+13,"RX",`Divide, ${s}`,`деление, ${n}`,"","F"),E(`A${d}`,t+14,"RX",`Add Unnormalized, ${s}`,`сложение без нормализации, ${n}`,"0,1,2,3","F"),E(`S${d}`,t+15,"RX",`Subtract Unnormalized, ${s}`,`вычитание без нормализации, ${n}`,"0,1,2,3","F")}E("NR",20,"RR","And","И логическое","0,1");E("N",84,"RX","And","И логическое","0,1");E("NI",148,"SI","And Immediate","И логическое, непосредственное","0,1");E("NC",212,"SS1","And Characters","И логическое","0,1");E("OR",22,"RR","Or","логическое ИЛИ","0,1");E("O",86,"RX","Or","логическое ИЛИ","0,1");E("OI",150,"SI","Or Immediate","логическое ИЛИ, непосредственное","0,1");E("OC",214,"SS1","Or Characters","логическое ИЛИ","0,1");E("XR",23,"RR","Exclusive Or","исключающее ИЛИ","0,1");E("X",87,"RX","Exclusive Or","исключающее ИЛИ","0,1");E("XI",151,"SI","Exclusive Or Immediate","исключающее ИЛИ непосредственное","0,1");E("XC",215,"SS1","Exclusive Or Characters","исключающее ИЛИ","0,1");E("CLR",21,"RR","Compare Logical","сравнение кодов","0,1,2");E("CL",85,"RX","Compare Logical","сравнение кодов","0,1,2");E("CLI",149,"SI","Compare Logical Immediate","сравнение непосредственное","0,1,2");E("CLC",213,"SS1","Compare Logical Characters","сравнение кодов","0,1,2");E("MVC",210,"SS1","Move Characters","пересылка символов","");E("MVI",146,"SI","Move Immediate","пересылка непосредственная","");E("MVN",209,"SS1","Move Numerics","пересылка цифр","");E("MVZ",211,"SS1","Move Zones","пересылка зон","");E("IC",67,"RX","Insert Character","прочитать символ","");E("STC",66,"RX","Store Character","запись в память символа","");E("TM",145,"SI","Test under Mask","проверить по маске","0,1,3");E("TS",147,"SI0","Test and Set","проверить и установить","0,1");E("TR",220,"SS1","Translate","перекодировать","");E("TRT",221,"SS1","Translate and Test","перекодировать и проверить","0,1,2");E("SLL",137,"RSs","Shift Left Single Logical","сдвиг влево кода","");E("SRL",136,"RSs","Shift Right Single Logical","сдвиг вправо кода","");E("SLDL",141,"RSs","Shift Left Double Logical","сдвиг влево двойной кода","");E("SRDL",140,"RSs","Shift Right Double Logical","сдвиг вправо двойной кода","");E("BCR",7,"RRm","Branch on Condition","условный переход","");E("BC",71,"RXm","Branch on Condition","условный переход","");E("BALR",5,"RR","Branch and Link","переход с возвратом","");E("BAL",69,"RX","Branch and Link","переход с возвратом","");E("BCTR",6,"RR","Branch on Count","переход по счетчику","");E("BCT",70,"RX","Branch on Count","переход по счетчику","");E("BXH",134,"RS","Branch on Index High","переход по индексу «больше»","");E("BXLE",135,"RS","Branch on Index Low or Equal","переход по индексу «меньше или равно»","");E("EX",68,"RX","Execute","выполнить","");E("SVC",10,"RRi","Supervisor Call","обращение к супервизору","");E("SPM",4,"RR1","Set Program Mask","установить маску программы","0,1,2,3");var Yn=[],we=new Map;for(let[e,...t]of[[15,"B"],[0,"NOP"],[2,"BH","BP"],[4,"BL","BM"],[8,"BE","BZ"],[1,"BO"],[13,"BNH","BNP"],[11,"BNL","BNM"],[7,"BNE","BNZ"],[14,"BNO"]])for(let s of t)for(let[n,r,d]of[[s,"BC","RX"],[s==="NOP"?"NOPR":s+"R","BCR","RR1"]]){let o={mnemonic:n,base:r,mask:e,shape:d};Yn.push(o),we.set(n,o)}function U(e,t){return(e>>>0).toString(16).toUpperCase().padStart(t,"0").slice(-t)}var Ft=new Map([[15,"B"],[0,"NOP"],[2,"BH"],[4,"BL"],[8,"BE"],[1,"BO"],[13,"BNH"],[11,"BNL"],[7,"BNE"],[14,"BNO"]]);function Xt(e){let t=Me[e[0]];if(!t)return{text:`DC    X'${U(e[0],2)}'`,length:2};let{mnemonic:s,shape:n,length:r}=t,d=e[1]??0,o=d>>4,l=d&15,i=(f)=>{let b=(e[f]??0)<<8|(e[f+1]??0);return{base:b>>12,disp:b&4095}},a=(f)=>f.padEnd(6),u;switch(n){case"RR":u=`${a(s)}${o},${l}`;break;case"RRm":{let f=Ft.get(o);u=f?`${a(f==="NOP"?"NOPR":f+"R")}${l}`:`${a(s)}${o},${l}`;break}case"RR1":u=`${a(s)}${o}`;break;case"RRi":u=`${a(s)}${d}`;break;case"RX":case"RXm":{let{base:f,disp:b}=i(2),h=l||f?`${b}(${l?l:""}${f?","+f:""})`:String(b),R=n==="RXm"?Ft.get(o):void 0;u=R?`${a(R)}${h}`:`${a(s)}${o},${h}`;break}case"RS":case"RSs":{let{base:f,disp:b}=i(2),h=f?`${b}(${f})`:String(b);u=n==="RS"?`${a(s)}${o},${l},${h}`:`${a(s)}${o},${h}`;break}case"SI":case"SI0":{let{base:f,disp:b}=i(2),h=f?`${b}(${f})`:String(b);u=n==="SI"?`${a(s)}${h},X'${U(d,2)}'`:`${a(s)}${h}`;break}case"SS1":case"SS2":{let f=i(2),b=i(4);if(n==="SS1")u=`${a(s)}${f.disp}(${d+1},${f.base}),${b.disp}(${b.base})`;else u=`${a(s)}${f.disp}(${o+1},${f.base}),${b.disp}(${l+1},${b.base})`;break}}return{text:u,length:r}}var Oe=new Set(["SAVE","RETURN","OPEN","CLOSE","GET","PUT","DCB","WTO","ABEND","YREGS"]);function G(e,t,s=""){let n=e.padEnd(8)+" "+t.padEnd(5)+" "+s;if(n.length<=71)return n.trimEnd();let r=[],d=n;while(d.length>71){let o=d.lastIndexOf(",",70)+1;r.push(d.slice(0,o).padEnd(71)+"X"),d=" ".repeat(15)+d.slice(o)}return r.push(d),r.join(`
`)}function Vt(e){let t=/^\((\d+)(?:,(\d+))?\)$/.exec(e??"");if(!t)throw Error(`expected a register range such as (14,12), got ${e||"nothing"}`);let s=Number(t[1]),n=Number(t[2]??t[1]);if(s>15||n>15)throw Error("register outside 0..15");return{first:s,last:n}}function Ht(e,t){let s=/^\((\d+)\)$/.exec(t);if(s)return Number(s[1])===e?[]:[G("","LR",`${e},${s[1]}`)];return[G("","LA",`${e},${t}`)]}function Zn(e,t,s){let n=new Map;for(let r of e){if(!r)continue;let d=/^([A-Z]+)=(.*)$/i.exec(r);if(!d)throw Error(`${s} takes keyword operands, got ${r}`);let o=d[1].toUpperCase();if(!t.includes(o))throw Error(`${s} does not support ${o}=`);n.set(o,d[2])}return n}function ot(e){return e.startsWith("(")&&e.endsWith(")")?e.slice(1,-1):e}var zn={F:128,V:64,U:192};function Gt(e,t,s){let n=K(s),r=[],d=t??"",o=(l,i="")=>{r.push(G(d,l,i)),d=""};switch(e){case"YREGS":if(d)o("DS","0H");for(let l=0;l<16;l++)r.push(G(`R${l}`,"EQU",String(l)));break;case"SAVE":{let{first:l,last:i}=Vt(n[0]),a=n[2];if(a){let u=a==="*"?t??"":a;if(!u)throw Error("SAVE identifier * needs a label");let f=u.length,b=Math.ceil((5+f)/2)*2;o("B",`${b}(0,15)`),r.push(G("","DC",`AL1(${f})`)),r.push(G("","DC",`CL${f}'${u}'`))}o("STM",`${l},${i},${12+4*((l+2)%16)}(13)`);break}case"RETURN":{let l=n.filter((a)=>!/^RC=/i.test(a)),i=n.find((a)=>/^RC=/i.test(a))?.slice(3);if(l[0]){let{first:a,last:u}=Vt(l[0]);o("LM",`${a},${u},${12+4*((a+2)%16)}(13)`)}if(l[1]?.toUpperCase()==="T")o("MVI","12(13),X'FF'");else if(l[1])throw Error(`RETURN does not support ${l[1]}`);if(i!==void 0&&i!=="(15)")o("LA",`15,${i}`);o("BR","14");break}case"OPEN":case"CLOSE":{let l=K(ot(n[0]??"")),i=[];for(let a=0;a<l.length;a+=2){let u=l[a];if(!u)throw Error(`${e} needs a DCB name`);let f=ot(l[a+1]??"").toUpperCase(),b=0;if(e==="OPEN"){if(f==="OUTPUT")b=15;else if(f!==""&&f!=="INPUT")throw Error(`OPEN option ${f} is not supported`)}i.push({dcb:u,option:b})}if(!i.length)throw Error(`${e} needs a DCB name`);o("CNOP","0,4"),r.push(G("","BAL",`1,*+${4+4*i.length}`)),i.forEach(({dcb:a,option:u},f)=>{let b=f===i.length-1?128|u:u;r.push(G("","DC",`AL1(${b}),AL3(${a})`))}),r.push(G("","SVC",e==="OPEN"?"19":"20"));break}case"GET":case"PUT":{let[l,i]=n;if(!l)throw Error(`${e} needs a DCB name`);if(!i)throw Error(`${e} needs a work area (move mode)`);let a=[...Ht(1,l),...Ht(0,i)];if(/^\(1\)$/.test(i))throw Error(`${e} area cannot be in register 1`);for(let u of a){let[,f,b]=/^\s+(\S+)\s+(\S+)$/.exec(u);o(f,b)}o("L","15,48(0,1)"),r.push(G("","BALR","14,15"));break}case"DCB":{let l=Zn(n,["DSORG","MACRF","RECFM","LRECL","BLKSIZE","DDNAME","EODAD"],"DCB"),i=l.get("DDNAME");if(!i)throw Error("DCB needs DDNAME=");if(i.length>8||!/^[A-Z$#@][A-Z0-9$#@]*$/i.test(i))throw Error(`invalid DDNAME ${i}`);let a=l.get("DSORG")?.toUpperCase()??"PS";if(a!=="PS")throw Error(`DSORG=${a} is not supported; use PS`);let u=ot(l.get("MACRF")?.toUpperCase()??""),f={GM:18432,PM:72,GL:17408,PL:68}[u];if(f===void 0)throw Error("DCB needs MACRF=(GM) or MACRF=(PM)");if(u==="GL"||u==="PL")throw Error("locate mode (GL, PL) is not supported; use GM or PM");let b=l.get("RECFM")?.toUpperCase()??"F",h=/^([FVU])(B?)(A?)$/.exec(b);if(!h)throw Error(`RECFM=${b} is not supported`);if(h[1]!=="F")throw Error("only fixed-length records (RECFM=F, FB, FA, FBA) are supported");let R=zn[h[1]]|(h[2]?16:0)|(h[3]?4:0),T=l.get("LRECL")??"80",M=l.get("BLKSIZE")??T,Z=l.get("EODAD")??"0";o("DS","0F"),r.push(G("","DC","XL26'00'")),r.push(G("","DC","AL2(X'4000')")),r.push(G("","DC","XL4'00'")),r.push(G("","DC",`A(${Z})`)),r.push(G("","DC",`AL1(${R}),XL3'00'`)),r.push(G("","DC",`CL8'${i.toUpperCase()}'`)),r.push(G("","DC","A(0)")),r.push(G("","DC",`AL2(${f}),XL8'00'`)),r.push(G("","DC",`AL2(${M}),XL18'00'`)),r.push(G("","DC",`AL2(${T}),XL12'00'`));break}case"WTO":{let l=n[0]??"",i=/^'((?:[^']|'')*)'$/.exec(l);if(!i||n.length>1)throw Error("WTO takes one quoted message");let a=i[1],u=a.replace(/''/g,"'").replace(/&&/g,"&").length;if(!u)throw Error("WTO message is empty");let f=Math.ceil((8+u)/2)*2;o("CNOP","0,4"),r.push(G("","BAL",`1,*+${f}`)),r.push(G("","DC",`AL2(${u+4}),AL2(0)`)),r.push(G("","DC",`C'${a}'`)),r.push(G("","DS","0H")),r.push(G("","SVC","35"));break}case"ABEND":{let[l,i]=n;if(!l)throw Error("ABEND needs a completion code");if(i&&i.toUpperCase()!=="DUMP")throw Error(`ABEND does not support ${i}`);o("LA",`1,${l}`),r.push(G("","SVC","13"));break}}return r.join(`
`)}var be=80;function jn(e,t,s){let n=new Uint8Array(be).fill(64);return n[0]=2,n.set(le(e),1),n.set(le((t.slice(0,4).padEnd(4)+String(s).padStart(4,"0")).slice(0,8)),72),n}function _(e,t,s,n){for(let r=n-1;r>=0;r--,s=Math.floor(s/256))e[t+r]=s&255}function ue(e,t,s){let n=0;for(let r=0;r<s;r++)n=n*256+e[t+r];return n}function Wt(e){let t=[],s=e.name.replace(/[^A-Z0-9$#@]/g,"")||"ES",n=(l)=>{let i=jn(l,s,t.length+1);return t.push(i),i},r=n("ESD");_(r,10,16,2),_(r,14,1,2),r.set(le(e.name.padEnd(8).slice(0,8)),16),r[24]=0,_(r,25,e.origin,3),r[28]=64,_(r,29,e.length,3);for(let{address:l,bytes:i}of e.text)for(let a=0;a<i.length;a+=56){let u=i.slice(a,a+56),f=n("TXT");_(f,5,l+a,3),_(f,10,u.length,2),_(f,14,1,2),f.set(u,16)}for(let l=0;l<e.relocations.length;l+=7){let i=e.relocations.slice(l,l+7),a=n("RLD");_(a,10,i.length*8,2),i.forEach(({address:u,length:f},b)=>{let h=16+b*8;_(a,h,1,2),_(a,h+2,1,2),a[h+4]=f-1<<2&12,_(a,h+5,u,3)})}let d=n("END");_(d,5,e.entry,3),_(d,14,1,2);let o=new Uint8Array(t.length*be);return t.forEach((l,i)=>o.set(l,i*be)),o}function Yt(e){if(e.length===0||e.length%be)throw Error("object deck is not a sequence of 80-byte cards");let t={name:"",origin:0,length:0,text:[],relocations:[],entry:-1},s=!1;for(let n=0;n<e.length;n+=be){let r=e.subarray(n,n+be),d=n/be+1;if(r[0]!==2)throw Error(`card ${d}: not an object card`);let o=Le(r.subarray(1,4));if(s)throw Error(`card ${d}: ${o} after END`);switch(o){case"ESD":t.name=Le(r.subarray(16,24)).trimEnd(),t.origin=ue(r,25,3),t.length=ue(r,29,3);break;case"TXT":{let l=ue(r,10,2);if(l>56)throw Error(`card ${d}: TXT byte count ${l} exceeds 56`);t.text.push({address:ue(r,5,3),bytes:[...r.subarray(16,16+l)]});break}case"RLD":{let l=ue(r,10,2);for(let i=16;i<16+l;i+=8)t.relocations.push({address:ue(r,i+5,3),length:(r[i+4]>>2&3)+1});break}case"END":t.entry=ue(r,5,3),s=!0;break;default:throw Error(`card ${d}: unknown card type ${o}`)}}if(!s)throw Error("object deck has no END card");return t}function Zt(e,t,s){let n=s-e.origin;if(s+e.length>t.length)throw Error("program does not fit in storage");for(let{address:r,bytes:d}of e.text)t.set(d,r+n);for(let{address:r,length:d}of e.relocations){let o=r+n,l=ue(t,o,d)+n;_(t,o,l,d)}return e.entry+n}class te extends Error{line;column;detail;constructor(e,t,s){super(`line ${e}: ${s}`);this.line=e;this.column=t;this.detail=s}}class Ae extends Error{}var _t=new Set(["START","CSECT","DSECT","END","USING","DROP","EQU","ORG","LTORG","CNOP","DC","DS","TITLE","EJECT","SPACE","PRINT"]);var qn=/^[A-Z$#@][A-Z0-9$#@_]*$/i;function Kn(e,t){let s=!1,n=0;for(let r=t;r<e.length;r++){let d=e[r];if(d==="'"){if(!s&&ut(e,r))continue;s=!s}else if(!s&&d==="(")n++;else if(!s&&d===")")n--;else if(!s&&d===" ")return r}return e.length}function ut(e,t){return/L/i.test(e[t-1]??"")&&!/[A-Z0-9$#@_]/i.test(e[t-2]??"")&&/[A-Z$#@]/i.test(e[t+1]??"")}function zt(e){let t=!1;for(let s=0;s<e.length;s++)if(e[s]==="'"&&!(!t&&ut(e,s)))t=!t;else if(!t&&e[s]===","&&e[s+1]===" ")return e.slice(0,s+1);return e.trimEnd()}function jt(e){let t=e.split(/\r?\n/).map((n)=>n.replace(/\t/g," ")),s=[];for(let n=0;n<t.length;n++){let r=t[n],d=n+1;if(/^\s*$/.test(r)||r.startsWith("*")||r.startsWith(".*"))continue;let o=[r],l=r.length>=72&&r[71]!==" ",i=l?zt(r.slice(0,71)):r.slice(0,71);while(l){let M=t[++n];if(M===void 0)throw new te(d,72,"continuation line missing");if(o.push(M),!/^ {15}\S/.test(M))throw new te(n+1,1,"continuation must start in column 16");l=M.length>=72&&M[71]!==" ";let Z=M.slice(15,71);i+=l?zt(Z):Z}let a=0,u;if(i[0]!==" "){if(a=i.indexOf(" "),a<0)a=i.length;u=i.slice(0,a)}while(i[a]===" ")a++;let f=a+1,b=i.indexOf(" ",a);if(b<0)b=i.length;let h=i.slice(a,b).toUpperCase();if(!h)throw new te(d,1,"statement has no operation");a=b;while(i[a]===" ")a++;let R="",T=a+1;if(a<i.length&&!["EJECT","LTORG"].includes(h))R=i.slice(a,Kn(i,a));s.push({label:u,operation:h,operands:R,operandColumn:T,operationColumn:f,line:d,text:o,generated:!1})}return s}function K(e){if(e==="")return[];let t=[],s=0,n=!1,r=0;for(let d=0;d<e.length;d++){let o=e[d];if(o==="'"){if(!n&&ut(e,d))continue;n=!n}else if(n)continue;else if(o==="(")s++;else if(o===")")s--;else if(o===","&&s===0)t.push(e.slice(r,d)),r=d+1}if(n)throw Error("unterminated quoted string");if(s!==0)throw Error("unbalanced parentheses");return t.push(e.slice(r)),t}function _n(e,t){switch(e){case"X":if(!/^[0-9A-F]{1,8}$/i.test(t))throw Error(`invalid hexadecimal term X'${t}'`);return parseInt(t,16)|0;case"B":if(!/^[01]{1,32}$/.test(t))throw Error(`invalid binary term B'${t}'`);return parseInt(t,2)|0;case"C":{let s=le(t.replace(/''/g,"'").replace(/&&/g,"&"));if(!s.length||s.length>4)throw Error(`character term C'${t}' must have 1 to 4 characters`);return s.reduce((n,r)=>n*256+r,0)|0}}throw Error(`invalid term ${e}'${t}'`)}function fe(e,t){let s=0,n=()=>e[s],r=(f)=>{throw Error(f)};function d(){let f=s+1;while(f<e.length){if(e[f]==="'"){if(e[f+1]==="'"){f+=2;continue}break}f++}if(f>=e.length)r("unterminated quoted term");let b=e.slice(s+1,f);return s=f+1,b}function o(){let f=e.slice(s);if(f.startsWith("(")){s++;let h=a();if(n()!==")")r("missing )");return s++,{value:h.value,section:h.section,length:h.length}}if(f.startsWith("*"))return s++,{...t.location(),length:1};let b=/^\d+/.exec(f);if(b){s+=b[0].length;let h=Number(b[0]);if(h>2147483647)r(`number ${b[0]} too large`);return{value:h,section:0,length:1}}if(b=/^([XBC])'/i.exec(f),b){s++;let h=d();return{value:_n(b[1].toUpperCase(),h),section:0,length:1}}if(b=/^L'([A-Z$#@][A-Z0-9$#@_]*)/i.exec(f),b){s+=b[0].length;let h=t.symbol(b[1].toUpperCase());if(!h)throw new Ae(`undefined symbol ${b[1]}`);return{value:h.length,section:0,length:1}}if(f.startsWith("=")&&t.literal){let h=t.literal(f);return s=e.length,h}if(b=/^[A-Z$#@][A-Z0-9$#@_]*/i.exec(f),b){s+=b[0].length;let h=b[0].toUpperCase(),R=t.symbol(h);if(!R)throw new Ae(`undefined symbol ${b[0]}`);return{value:R.value,section:R.section,length:R.length}}return r(f?`unexpected ${f[0]} in expression`:"missing term")}function l(){if(n()==="+")return s++,l();if(n()==="-"){s++;let f=l();if(f.section)r("cannot negate a relocatable term");return{value:-f.value|0,section:0,length:f.length}}return o()}function i(){let f=l();while(n()==="*"||n()==="/"){let b=e[s++],h=l();if(f.section||h.section)r("relocatable term in multiplication or division");if(b==="*")f={value:Math.imul(f.value,h.value),section:0,length:f.length};else f={value:h.value===0?0:Math.trunc(f.value/h.value),section:0,length:f.length}}return f}function a(){let f=i();while(n()==="+"||n()==="-"){let b=e[s++],h=i();if(b==="+"){if(f.section&&h.section)r("sum of two relocatable terms");f={value:f.value+h.value|0,section:f.section||h.section,length:f.length}}else{if(h.section&&h.section!==f.section)r("invalid relocatable difference");f={value:f.value-h.value|0,section:h.section?0:f.section,length:f.length}}}return f}if(!e)r("missing expression");let u=a();if(s!==e.length)r(`unexpected ${e[s]} in expression`);return u}function Qn(e){if(!e.endsWith(")"))return{expression:e};let t=0,s=!1;for(let n=e.length-1;n>=0;n--){let r=e[n];if(r==="'")s=!s;if(s)continue;if(r===")")t++;else if(r==="("){if(t--,t===0){if(n===0)return{expression:e};let d=e.slice(0,n);if(/[+\-*/(]$/.test(d))return{expression:e};return{expression:d,inner:K(e.slice(n+1,-1))}}}}return{expression:e}}var qt={C:1,X:1,B:1,F:4,H:2,E:4,D:8,A:4,Y:2,P:1,Z:1},Jn={F:4,H:2,E:4,D:8,A:4,Y:2};function Qt(e){return e.replace(/''/g,"'").replace(/&&/g,"&")}function Ze(e){let t=/^([+-]?)(\d*)(?:\.(\d*))?$/.exec(e.trim());if(!t||!(t[2]+(t[3]??"")))throw Error(`invalid decimal value ${e}`);return{negative:t[1]==="-",digits:(t[2]+(t[3]??"")).replace(/^0+(?=\d)/,"")}}function er(e){return Math.floor(Ze(e).digits.length/2)+1}function at(e,t,s){let n=e,r=1,d=/^\d+/.exec(n);if(d)r=Number(d[0]),n=n.slice(d[0].length);else if(n.startsWith("(")){let f=ct(n,0);r=t(n.slice(1,f)),n=n.slice(f+1)}if(r<0)throw Error("negative duplication factor");let o=n[0]?.toUpperCase();if(!o||!(o in qt))throw Error(`unknown constant type in ${e}`);n=n.slice(1);let l;if(/^L/i.test(n)){if(n=n.slice(1),d=/^\d+/.exec(n),d)l=Number(d[0]),n=n.slice(d[0].length);else if(n.startsWith("(")){let f=ct(n,0);l=t(n.slice(1,f)),n=n.slice(f+1)}else throw Error(`missing length after L in ${e}`);if(l<1||l>(o==="C"||o==="X"||o==="B"?256:o==="P"||o==="Z"?16:8))throw Error(`length ${l} invalid for type ${o}`)}let i=[],a;if(n.startsWith("'")){let f=1;while(f<n.length){if(n[f]==="'"){if(n[f+1]==="'"){f+=2;continue}break}f++}if(f>=n.length)throw Error("unterminated constant");if(f!==n.length-1)throw Error(`unexpected text after constant in ${e}`);if(a=n.slice(1,f),o==="A"||o==="Y")throw Error(`type ${o} takes a parenthesized value`);if(o==="C")i.push(a);else i.push(...a.split(","))}else if(n.startsWith("(")){if(o!=="A"&&o!=="Y")throw Error(`type ${o} takes a quoted value`);if(ct(n,0)!==n.length-1)throw Error(`unexpected text after constant in ${e}`);i.push(...K(n.slice(1,-1)))}else if(n)throw Error(`invalid constant ${e}`);else if(!s)throw Error(`DC ${e} needs a value`);let u=qt[o];if(i.length)switch(o){case"C":u=le(Qt(i[0])).length;break;case"X":u=Math.ceil(i[0].replace(/\s/g,"").length/2);break;case"B":u=Math.ceil(i[0].length/8);break;case"P":u=er(i[0]);break;case"Z":u=Ze(i[0]).digits.length;break}if(o==="C"&&i.length&&u===0&&l===void 0)throw Error("empty character constant");return{type:o,duplication:r,length:l??Math.max(u,1),explicitLength:l!==void 0,alignment:l===void 0?Jn[o]??1:1,values:i,nominal:a}}function ct(e,t){let s=0,n=!1;for(let r=t;r<e.length;r++){if(e[r]==="'")n=!n;if(n)continue;if(e[r]==="(")s++;else if(e[r]===")"&&--s===0)return r}throw Error("unbalanced parentheses")}function lt(e){let t=e.type==="C"||e.type==="X"||e.type==="B"||!e.values.length?1:e.values.length;return e.duplication*e.length*t}function dt(e,t){let s=[];for(let n=t-1;n>=0;n--)s.push(Number(BigInt(e)>>BigInt(8*n)&255n));return s}function tr(e,t){let{negative:s,digits:n}=Ze(e),r=[...n].map(Number);if(r.push(s?13:12),r.length%2)r.unshift(0);if(r.length/2>t)r.splice(0,r.length-t*2);while(r.length<t*2)r.unshift(0,0);let d=[];for(let o=0;o<r.length;o+=2)d.push(r[o]<<4|r[o+1]);return d}function nr(e,t){let{negative:s,digits:n}=Ze(e),r=[...n.padStart(t,"0").slice(-t)].map((d)=>240|Number(d));return r[r.length-1]=(s?208:192)|r[r.length-1]&15,r}function Kt(e,t,s){let{type:n,length:r}=e,d=[];for(let o of e.values){let l=d.length;switch(n){case"C":{let a=le(Qt(o)).slice(0,r);while(a.length<r)a.push(64);d.push(...a);break}case"X":{let i=o.replace(/\s/g,"");if(!/^[0-9A-F]*$/i.test(i))throw Error(`invalid hexadecimal constant X'${o}'`);let a=i.padStart(r*2,"0").slice(-r*2);for(let u=0;u<a.length;u+=2)d.push(parseInt(a.slice(u,u+2),16));break}case"B":{if(!/^[01]+$/.test(o))throw Error(`invalid binary constant B'${o}'`);let i=o.padStart(r*8,"0").slice(-r*8);for(let a=0;a<i.length;a+=8)d.push(parseInt(i.slice(a,a+8),2));break}case"F":case"H":{let i=/^([+-]?\d+)(?:E\+?(\d+))?$/i.exec(o.trim());if(!i)throw Error(`invalid ${n} constant ${o}`);let a=Number(i[1])*10**Number(i[2]??0),u=2**(r*8-1);if(a<-u||a>=u)throw Error(`${n} constant ${o} does not fit in ${r} bytes`);d.push(...dt(a,r));break}case"P":d.push(...tr(o,r));break;case"Z":d.push(...nr(o,r));break;case"E":case"D":{let i=o.trim();if(!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:E[+-]?\d+)?$/i.test(i))throw Error(`invalid ${n} constant ${o}`);let a=Ut(i,n==="D"),f=dt(0,8).map((b,h)=>Number(a>>BigInt(56-8*h)&255n)).slice(0,n==="D"?8:4);d.push(...f.slice(0,r));while(d.length-l<r)d.push(0);break}case"A":case"Y":{let i=t(o,l);if(i.section){if(r<2)throw Error(`relocatable ${n}-constant needs a length of at least 2`);s(l,r,i.section)}let a=2**(r*8);if(!i.section&&(i.value<-(a/2)||i.value>=a))throw Error(`value ${i.value} does not fit in ${r} bytes`);d.push(...dt(i.value,r));break}}}return d}var rr=20000;function Jt(e){let t=jt(e),s=new Map,n=[],r=new Map,d=[],o=[],l=[],i,a,u,f=!1,b=(c,p,S)=>{if(p instanceof te)throw p;let A=p.message;if(c.call)c=c.call;else if(c.generated)throw new te(c.line,1,A);let B=c.text.join(`
`),m=c.operandColumn,g=S?B.toUpperCase().indexOf(S.toUpperCase(),c.operandColumn-1):-1,L=c.text[0].length;if(g>=0&&g<L)m=g+1;else if(!c.operands)m=c.operationColumn;throw new te(c.line,m,A)},h=(c,p)=>({symbol:(S)=>s.get(S),location:()=>({value:p,section:c?.id??0})});function R(c){if(!a)i=a={id:1,name:"",dummy:!1,location:0,highest:0,origin:0},n.push(i);return a}function T(c,p,S,A,B){if(!qn.test(p))b(c,Error(`invalid symbol ${p}`),p);if(p.length>8)b(c,Error(`symbol ${p} is longer than 8 characters`),p);let m=p.toUpperCase(),g=s.get(m);if(g)b(c,Error(`duplicate symbol ${p} (first defined on line ${g.line})`),p);s.set(m,{value:S,section:A,length:B,line:c.line})}function M(c,p){c.location=Math.ceil(c.location/p)*p}function Z(c,p){if(c.location+=p,c.highest=Math.max(c.highest,c.location),c.location>16777215)throw Error("location counter exceeds 24 bits")}function x(c,p){let S=p,A=r.get(S);if(!A){let B=p.slice(1),m=at(B,(g)=>C(c,g),!1);if(m.duplication===0)throw Error("literal with zero duplication factor");A={text:p,constant:m},r.set(S,A),d.push(A)}return A}function C(c,p){let S=a,A=fe(p,h(S,S?.location??0));if(A.section)throw Error(`${p} must be absolute`);return A.value}function O(c){if(!d.length)return;let p=R(c);if(p.dummy)b(c,Error("literal pool inside a DSECT"));M(p,8);let S=(m)=>{let g=lt(m.constant);return[8,4,2].find((L)=>m.constant.alignment===L||g%L===0)??1},A=(m)=>m.constant.alignment===S(m)?0:1,B=[...d].sort((m,g)=>S(g)-S(m)||A(m)-A(g));for(let m of B){M(p,m.constant.alignment),m.address=p.location,m.section=p;let g={statement:{...c,label:void 0,operation:"LITERAL",operands:m.text,text:[`${" ".repeat(9)}${m.text}`],generated:!0},section:p,address:p.location,length:lt(m.constant)};m.item=g,o.push(g),Z(p,g.length)}d=[]}let w=[...t],y=0;while(w.length){let c=w.shift();if(++y>rr)b(c,Error("too many statements"));if(f)b(c,Error("statement after END"));let{operation:p,label:S}=c;try{if(Oe.has(p)){let m=jt(Gt(p,S,c.operands)).map((g)=>({...g,line:c.line,generated:!0,call:c}));o.push({statement:c,section:a??R(c),address:a?.location??0,length:0}),w.unshift(...m);continue}let A=ge.get(p),B=we.get(p);if(A||B){let m=R(c),g=A?.length??(B.base==="BCR"?2:4);if(M(m,2),S)T(c,S,m.location,m.id,g);o.push({statement:c,section:m,address:m.location,length:g});for(let L of K(c.operands))if(L.startsWith("="))x(c,L);Z(m,g);continue}switch(p){case"START":case"CSECT":{let m=!i,g=i??R(c);if(p==="START"){if(!m&&(g.highest>0||g.name))throw Error("START must come before any other statement");if(c.operands)g.location=C(c,c.operands),M(g,8),g.origin=g.highest=g.location}if(S){let L=S.toUpperCase();if(g.name&&g.name!==L)throw Error("only one control section is supported");if(!g.name)g.name=L,T(c,S,g.location,g.id,1)}a=g,o.push({statement:c,section:i,address:i.location,length:0});break}case"DSECT":{if(!S)throw Error("DSECT needs a name");let m=S.toUpperCase(),g=n.find((L)=>L.dummy&&L.name===m);if(!g)g={id:n.length+1,name:m,dummy:!0,location:0,highest:0,origin:0},n.push(g),T(c,S,0,g.id,1);a=g,o.push({statement:c,section:g,address:g.location,length:0});break}case"EQU":{let m=a??R(c),g={statement:c,section:m,address:m.location,length:0};if(o.push(g),!S)throw Error("EQU needs a label");try{let[L,V]=K(c.operands),k=fe(L,h(m,m.location)),N=V?C(c,V):k.section?k.length??1:1;T(c,S,k.value,k.section,N),g.display=k.value}catch(L){if(!(L instanceof Ae))throw L;l.push({statement:c,item:g})}break}case"DC":case"DS":{let m=R(c),g=K(c.operands);if(!g.length)throw Error(`${p} needs an operand`);let L=!0;for(let V of g){let k=at(V,(D)=>C(c,D),p==="DS");if(p==="DC"&&m.dummy);if(M(m,k.alignment),L){if(S)T(c,S,m.location,m.id,k.length);L=!1}let N=lt(k);o.push({statement:{...c,operands:V},section:m,address:m.location,length:N}),Z(m,N)}break}case"ORG":{let m=R(c);if(S)T(c,S,m.location,m.id,1);if(!c.operands)m.location=m.highest;else{let g=fe(c.operands,h(m,m.location));if(g.section!==m.id)throw Error("ORG operand must be in the current section");if(g.value<0)throw Error("ORG below zero");m.location=g.value,m.highest=Math.max(m.highest,g.value)}o.push({statement:c,section:m,address:m.location,length:0});break}case"CNOP":{let m=R(c),[g,L]=K(c.operands),V=C(c,g??""),k=C(c,L??"");if(![4,8].includes(k)||V%2||V<0||V>=k)throw Error("invalid CNOP operands");M(m,2);let N=m.location,D=Math.floor(N/k)*k+V;if(D<N)D+=k;if(o.push({statement:c,section:m,address:N,length:D-N}),Z(m,D-N),S)T(c,S,m.location,m.id,1);break}case"LTORG":{let m=R(c);if(O(c),o.push({statement:c,section:m,address:m.location,length:0}),S)T(c,S,m.location,m.id,1);break}case"USING":case"DROP":case"TITLE":case"EJECT":case"SPACE":case"PRINT":{let m=a??R(c);o.push({statement:c,section:m,address:m.location,length:0});break}case"END":{let m=i??R(c);if(a=m,O(c),c.operands)u={text:c.operands,statement:c};o.push({statement:c,section:m,address:m.location,length:0}),f=!0;break}default:throw Error(`unknown operation ${c.operation}`)}}catch(A){b(c,A,A instanceof Ae?/symbol (\S+)/.exec(A.message)?.[1]:void 0)}}if(!f){let c=t.at(-1);if(!c)throw new te(1,1,"empty program");throw new te(c.line,1,"missing END statement")}for(let c=!0;l.length&&c;){c=!1;for(let p of[...l]){let{statement:S,item:A}=p;try{let[B,m]=K(S.operands),g=fe(B,h(A.section,A.address)),L=m?fe(m,h(A.section,A.address)).value:1;T(S,S.label,g.value,g.section,L),A.display=g.value,l.splice(l.indexOf(p),1),c=!0}catch(B){if(!(B instanceof Ae))b(S,B)}}}if(l.length){let{statement:c}=l[0];try{fe(K(c.operands)[0],h(void 0,0))}catch(p){b(c,p,/symbol (\S+)/.exec(p.message)?.[1])}}let P=i,X=P.origin,I=new Map,z=[],We=[],re=[],ae=[];function $t(c,p){if(!p.section){if(p.value>=0&&p.value<=4095)return{base:0,displacement:p.value};throw Error(`displacement ${p.value} outside 0..4095`)}let S;for(let A of ae){if(A.section!==p.section)continue;let B=p.value-A.base;if(B<0||B>4095)continue;if(!S||B<S.displacement||B===S.displacement&&A.register>S.base)S={base:A.register,displacement:B}}if(!S)throw Error("address is not covered by an active USING");return S}function kt(c,p=c.address){return{symbol:(S)=>s.get(S),location:()=>({value:p,section:c.section.id}),literal:(S)=>{let A=r.get(S);if(!A||A.address===void 0)throw Error(`literal ${S} has no pool`);return{value:A.address,section:A.section.id,length:A.constant.length}}}}function $e(c,p){return fe(p,kt(c))}function Nt(c,p,S){return fe(S,kt(c,p))}function Ce(c,p,S,A,B){let m=$e(c,p);if(m.section)throw Error(`${B} ${p} must be absolute`);if(m.value<S||m.value>A)throw Error(`${B} ${p} outside ${S}..${A}`);return m.value}let J=(c,p)=>Ce(c,p,0,15,"register");function ce(c,p,S,A){let{expression:B,inner:m}=p.startsWith("=")?{expression:p,inner:void 0}:Qn(p),g=$e(c,B),L=0,V,k;if(m){if(S==="none"&&m.length>1)throw Error(`index not allowed in ${p}`);if(m.length>2)throw Error(`too many parenthesized values in ${p}`);let[N,D]=m.length===1&&S==="none"?["",m[0]]:m;if(S==="index"&&N!=="")L=J(c,N);if(S==="length"){if(N==="")throw Error(`missing length in ${p}`);L=Ce(c,N,0,256,"length")}if(D!==void 0&&D!==""){if(V=J(c,D),g.section)throw Error(`explicit base with relocatable displacement in ${p}`);if(g.value<0||g.value>4095)throw Error(`displacement ${g.value} outside 0..4095`);k=g.value}else({base:V,displacement:k}=$t(c.statement,g))}else if({base:V,displacement:k}=$t(c.statement,g),S==="length")L=A?A(g):g.length??1;return{word:V<<12|k,field:L,address:g.section?g.value:void 0}}function In(c,p,S,A,B){let m=K(c.statement.operands),g=(D)=>{if(m.length!==D)throw Error(`${p} expects ${D} operand${D===1?"":"s"}`)},L=S.opcode,V,k,N;switch(A){case"RR":g(2),N=[L,J(c,m[0])<<4|J(c,m[1])];break;case"RRm":if(B!==void 0)g(1),N=[L,B<<4|J(c,m[0])];else g(2),N=[L,Ce(c,m[0],0,15,"mask")<<4|J(c,m[1])];break;case"RR1":g(1),N=[L,J(c,m[0])<<4];break;case"RRi":g(1),N=[L,Ce(c,m[0],0,255,"SVC number")];break;case"RX":case"RXm":{let D,Y;if(B!==void 0)g(1),D=B,Y=m[0];else g(2),D=A==="RXm"?Ce(c,m[0],0,15,"mask"):J(c,m[0]),Y=m[1];let{word:ee,field:Fn,address:Xn}=ce(c,Y,"index");k=Xn,N=[L,D<<4|Fn,ee>>8,ee&255];break}case"RS":{g(3);let{word:D,address:Y}=ce(c,m[2],"none");k=Y,N=[L,J(c,m[0])<<4|J(c,m[1]),D>>8,D&255];break}case"RSs":{g(2);let{word:D,address:Y}=ce(c,m[1],"none");k=Y,N=[L,J(c,m[0])<<4,D>>8,D&255];break}case"SI":case"SI0":{g(A==="SI"?2:1);let{word:D,address:Y}=ce(c,m[0],"none");V=Y;let ee=A==="SI"?$e(c,m[1]):{value:0,section:0};if(ee.section)throw Error("immediate operand must be absolute");if(ee.value<0||ee.value>255)if(ee.value>=-128&&ee.value<0)ee.value&=255;else throw Error(`immediate operand ${m[1]} outside 0..255`);N=[L,ee.value,D>>8,D&255];break}case"SS1":{g(2);let D=ce(c,m[0],"length"),Y=ce(c,m[1],"none");if(V=D.address,k=Y.address,D.field>256)throw Error(`length ${D.field} outside 0..256`);N=[L,Math.max(D.field-1,0),D.word>>8,D.word&255,Y.word>>8,Y.word&255];break}case"SS2":{g(2);let D=ce(c,m[0],"length"),Y=ce(c,m[1],"length");V=D.address,k=Y.address;for(let ee of[D.field,Y.field])if(ee>16)throw Error(`length ${ee} outside 0..16`);N=[L,Math.max(D.field-1,0)<<4|Math.max(Y.field-1,0),D.word>>8,D.word&255,Y.word>>8,Y.word&255];break}}return{bytes:N,addr1:V,addr2:k}}function Ye(c,p,S){if(c.section.dummy)return;if(S.forEach((A,B)=>I.set(p+B,A)),S.length)We.push({line:c.statement.line,address:p,length:S.length})}for(let c of o){let{statement:p}=c,{operation:S}=p;try{let A=ge.get(S),B=we.get(S);if(A||B){if(c.section.dummy)throw Error("instructions are not allowed in a DSECT");let m=A??ge.get(B.base),g=B?B.base==="BCR"?"RRm":"RXm":m.shape,{bytes:L,addr1:V,addr2:k}=In(c,S,m,g,B?.mask);Ye(c,c.address,L),re.push({item:c,bytes:L,addr1:V,addr2:k});continue}switch(S){case"DC":case"DS":{let m=at(p.operands,(L)=>Ce(c,L,-2147483648,2147483647,"value"),S==="DS");if(S==="DS"||c.section.dummy){re.push({item:c,bytes:[]});break}let g=[];for(let L=0;L<m.duplication;L++){let V=g.length;g.push(...Kt(m,(k,N)=>Nt(c,c.address+V+N,k),(k,N,D)=>{if(D===P.id)z.push({address:c.address+V+k,length:N})}))}Ye(c,c.address,g),re.push({item:c,bytes:g});break}case"LITERAL":{let g=r.get(p.operands).constant,L=[];for(let V=0;V<g.duplication;V++){let k=L.length;L.push(...Kt(g,(N,D)=>Nt(c,c.address+k+D,N),(N,D,Y)=>{if(Y===P.id)z.push({address:c.address+k+N,length:D})}))}Ye(c,c.address,L),re.push({item:c,bytes:L});break}case"CNOP":{let m=[];for(let g=0;g<c.length;g+=2)m.push(7,0);Ye(c,c.address,m),re.push({item:c,bytes:m});break}case"USING":{let[m,...g]=K(p.operands);if(!m||!g.length)throw Error("USING needs a base address and a register");let L=$e(c,m),V=g.map((k)=>J(c,k));for(let[k,N]of V.entries())if(ae=ae.filter((D)=>D.register!==N),N!==0)ae.push({register:N,base:L.value+4096*k,section:L.section});re.push({item:c,bytes:[],addr2:L.section?L.value:void 0});break}case"DROP":{let m=K(p.operands).map((g)=>J(c,g));if(!m.length)ae=[];for(let g of m){if(!ae.some((L)=>L.register===g))throw Error(`register ${g} has no USING`);ae=ae.filter((L)=>L.register!==g)}re.push({item:c,bytes:[]});break}default:re.push({item:c,bytes:[]})}}catch(A){b(p,A,/(?:symbol|register|operand) (\S+)/.exec(A.message)?.[1])}}let vt=X;if(u){let c=o.find((p)=>p.statement===u.statement);try{let p=$e(c,u.text);if(p.section!==P.id)throw Error("END operand must be an address in the control section");vt=p.value}catch(p){b(u.statement,p)}}let Pn=[...I.keys()].sort((c,p)=>c-p),it=[];for(let c of Pn){let p=it.at(-1);if(p&&p.address+p.bytes.length===c)p.bytes.push(I.get(c));else it.push({address:c,bytes:[I.get(c)]})}let Un=Math.ceil((P.highest-X)/8)*8,Mt={name:P.name||"ES",origin:X,length:Un,text:it,relocations:z.sort((c,p)=>c.address-p.address),entry:vt},Ot=[...s.entries()].map(([c,p])=>({name:c,value:p.value,length:p.length,section:p.section===0?"ABS":n[p.section-1].name||"(PC)"})).sort((c,p)=>c.name.localeCompare(p.name));return{deck:Wt(Mt),module:Mt,listing:sr(re,o,Ot),emissions:We,symbols:Ot}}function sr(e,t,s){let n=new Map(e.map((l)=>[l.item,l])),r=["  LOC  OBJECT CODE      ADDR1 ADDR2  STMT   SOURCE STATEMENT"],d=0,o;for(let l of t){let i=n.get(l),{statement:a}=l,u=o!==void 0&&a.text===o.text;o=a;let f=i?.bytes??[],b=(x)=>{let C=x.map((O)=>U(O,2)).join("");return a.operation==="DC"||a.operation==="LITERAL"||a.operation==="CNOP"?C.slice(0,16):C.replace(/^(.{4})(.{4})?(.{4})?$/,(O,w,y,P)=>[w,y,P].filter(Boolean).join(" "))},R=!["EQU","USING","DROP","TITLE","EJECT","SPACE","PRINT","END"].includes(a.operation)&&!Oe.has(a.operation)?U(l.address,6):"      ",T=b(f.slice(0,8)).padEnd(16),M=i?.addr1!==void 0?U(i.addr1,5):"     ",Z=i?.addr2!==void 0?U(i.addr2,5):"     ";if(a.operation==="EQU"&&l.display!==void 0)Z=U(l.display,5);if(u){if(f.length)r.push(`${R} ${T} ${M} ${Z}`.trimEnd())}else{d++;let x=a.generated?"+":" ";a.text.forEach((C,O)=>{let w=O===0?`${R} ${T} ${M} ${Z} ${String(d).padStart(5)} ${x}`:`${" ".repeat(6)} ${" ".repeat(16)} ${" ".repeat(5)} ${" ".repeat(5)} ${" ".repeat(5)} ${x}`;r.push(`${w}${C}`.trimEnd())})}}r.push("","SYMBOL    LENGTH  VALUE   SECTION");for(let l of s)r.push(`${l.name.padEnd(8)} ${String(l.length).padStart(7)}  ${U(l.value,6)}  ${l.section}`);return r.join(`
`)+`
`}var se=65536,me=4096,en=256,tn=264,nn=272,ir=512,ft=640,or={1:"operation exception",2:"privileged-operation exception",3:"execute exception",4:"protection exception",5:"addressing exception",6:"specification exception",7:"data exception",8:"fixed-point-overflow exception",9:"fixed-point-divide exception",10:"decimal-overflow exception",11:"decimal-divide exception",12:"exponent-overflow exception",13:"exponent-underflow exception",14:"significance exception",15:"floating-point-divide exception"},ar=new Set([8,9,128,130,131,132,133,156,157,158,159]);class H extends Error{code;constructor(e){super(or[e]);this.code=e}}class he extends Error{code;reason;constructor(e,t){super(`ABEND ${e}: ${t}`);this.code=e;this.reason=t}}var xe=2147483648,ht=(1n<<60n)-1n;class mt{options;memory=new Uint8Array(se);gpr=new Int32Array(16);fpr=[0n,0n,0n,0n];cc=0;programMask=0;address=0;ilc=0;interruptCode=0;steps=0;outcome;entry=0;dataSets=new Map;executing=!1;constructor(e={}){this.options=e}load(e){let t=e instanceof Uint8Array?Yt(e):e;return this.memory.fill(0),this.entry=Zt(t,this.memory,me),this.memory.set([10,3],en),this.memory.set([10,250,7,254],tn),this.memory.set([10,251,7,254],nn),this.write32(ft,2147483648|ft+4|0),this.gpr.fill(0),this.gpr[1]=ft,this.gpr[13]=ir,this.gpr[14]=en,this.gpr[15]=this.entry,this.fpr.fill(0n),this.address=this.entry,this.cc=0,this.programMask=0,this.steps=0,this.outcome=void 0,this.dataSets.clear(),this}run(){let e=this.options.maxSteps??1/0;while(!this.outcome){if(this.steps>=e){this.outcome={kind:"limit"};break}this.step()}return this.outcome}step(){if(this.outcome)return;let e=this.address;try{if(this.steps++,this.execute(e),this.options.trace)this.traceLine(e)}catch(t){if(t instanceof H){if(this.interruptCode=t.code,this.options.trace)this.traceLine(e);this.outcome={kind:"abend",code:`S0C${U(t.code,1)}`,reason:`${t.message} at ${U(e,6)}`}}else if(t instanceof he)this.outcome={kind:"abend",code:t.code,reason:t.reason};else throw t;if(this.outcome?.kind==="abend")this.dump()}}psw(){let e=(this.ilc&3)<<30|this.cc<<28|this.programMask<<24|this.address&16777215;return`FF05${U(this.interruptCode,4)} ${U(e,8)}`}traceLine(e){let t=Me[this.memory[e]]?.length??2,s=Array.from(this.memory.subarray(e,e+t),(r)=>U(r,2)).join(""),n=Xt(this.memory.subarray(e,e+6)).text;this.options.diagnostic?.(`${U(e,6)}  ${s.padEnd(12)}  ${n.padEnd(28)} CC=${this.cc}`)}registerDump(){let e=[`PSW ${this.psw()}`];for(let t=0;t<16;t+=4)e.push(Array.from({length:4},(s,n)=>`R${String(t+n).padEnd(2)} ${U(this.gpr[t+n],8)}`).join("  "));return e.push(this.fpr.map((t,s)=>`F${s*2} ${t.toString(16).toUpperCase().padStart(16,"0")}`).join("  ")),e}dump(){let e=this.options.diagnostic;if(!e||this.outcome?.kind!=="abend")return;e(`ABEND ${this.outcome.code}  ${this.outcome.reason}`);for(let t of this.registerDump())e(t)}check(e,t){if(e<0||e+t>se)throw new H(5)}aligned(e,t){if(e%t)throw new H(6)}read8(e){return this.check(e,1),this.memory[e]}read16(e){return this.check(e,2),this.memory[e]<<8|this.memory[e+1]}read32(e){this.check(e,4);let t=this.memory;return t[e]<<24|t[e+1]<<16|t[e+2]<<8|t[e+3]|0}read64(e){return BigInt(this.read32(e)>>>0)<<32n|BigInt(this.read32(e+4)>>>0)}write8(e,t){this.check(e,1),this.memory[e]=t&255}write16(e,t){this.check(e,2),this.memory[e]=t>>8&255,this.memory[e+1]=t&255}write32(e,t){this.check(e,4),this.memory[e]=t>>>24&255,this.memory[e+1]=t>>>16&255,this.memory[e+2]=t>>>8&255,this.memory[e+3]=t&255}write64(e,t){this.write32(e,Number(t>>32n&0xffffffffn)|0),this.write32(e+4,Number(t&0xffffffffn)|0)}execute(e,t=0,s=!1){if(e&1)throw new H(6);let n=this.read8(e),r=Me[n];if(ar.has(n))throw new H(2);if(!r)throw new H(1);let d=r.length;this.check(e,d);let o=this.memory,l=o[e+1]|t;if(!s)this.ilc=d/2,this.address=e+d;let i=l>>4,a=l&15,u=this.gpr,f=(x)=>x?u[x]:0,b=(x)=>{let C=o[e+x]<<8|o[e+x+1];return f(C>>12)+(C&4095)&16777215},h=0;if(r.format==="RX")h=f(a)+b(2)&16777215;else if(r.format==="RS"||r.format==="SI")h=b(2);let R=(x)=>(this.aligned(x,4),this.read32(x)),T=(x)=>(this.aligned(x,2),this.read16(x)<<16>>16),M=(x)=>{if(x&1)throw new H(6)},Z=(x)=>{if(x&9)throw new H(6);return x>>1};switch(n){case 24:u[i]=u[a];break;case 88:u[i]=R(h);break;case 72:u[i]=T(h);break;case 65:u[i]=h;break;case 18:u[i]=u[a],this.cc=this.sign(u[i]);break;case 19:this.loadComplement(i,-u[a]);break;case 16:this.loadComplement(i,Math.abs(u[a]));break;case 17:u[i]=-Math.abs(u[a])|0,this.cc=u[i]?1:0;break;case 152:{this.aligned(h,4);for(let x=i,C=h;;x=x+1&15,C+=4)if(u[x]=this.read32(C),x===a)break;break}case 80:this.aligned(h,4),this.write32(h,u[i]);break;case 64:this.aligned(h,2),this.write16(h,u[i]);break;case 144:{this.aligned(h,4);for(let x=i,C=h;;x=x+1&15,C+=4)if(this.write32(C,u[x]),x===a)break;break}case 67:u[i]=u[i]&-256|this.read8(h);break;case 66:this.write8(h,u[i]);break;case 26:this.add(i,u[a]);break;case 90:this.add(i,R(h));break;case 74:this.add(i,T(h));break;case 27:this.add(i,u[a],!0);break;case 91:this.add(i,R(h),!0);break;case 75:this.add(i,T(h),!0);break;case 30:this.addLogical(i,u[a]);break;case 94:this.addLogical(i,R(h));break;case 31:this.addLogical(i,u[a],!0);break;case 95:this.addLogical(i,R(h),!0);break;case 28:M(i),this.multiply(i,u[a]);break;case 92:M(i),this.multiply(i,R(h));break;case 76:u[i]=Number(BigInt.asIntN(32,BigInt(u[i])*BigInt(T(h))));break;case 29:M(i),this.divide(i,u[a]);break;case 93:M(i),this.divide(i,R(h));break;case 25:this.cc=this.compare(u[i],u[a]);break;case 89:this.cc=this.compare(u[i],R(h));break;case 73:this.cc=this.compare(u[i],T(h));break;case 79:{this.aligned(h,8);let x=this.readPacked(h,8);if(u[i]=Number(BigInt.asIntN(32,x)),x>=BigInt(xe)||x<-BigInt(xe))throw new H(9);break}case 78:this.aligned(h,8),this.writePacked(h,8,BigInt(u[i]));break;case 139:this.shiftLeftArithmetic(i,h&63,!1);break;case 143:M(i),this.shiftLeftArithmetic(i,h&63,!0);break;case 138:{let x=h&63;u[i]=x>31?u[i]>>31:u[i]>>x,this.cc=this.sign(u[i]);break}case 142:{M(i);let x=this.pair(i)>>BigInt(h&63);this.setPair(i,x),this.cc=x===0n?0:x<0n?1:2;break}case 137:{let x=h&63;u[i]=x>31?0:u[i]<<x;break}case 136:{let x=h&63;u[i]=x>31?0:u[i]>>>x;break}case 141:M(i),this.setPair(i,BigInt.asUintN(64,this.pair(i)<<BigInt(h&63)));break;case 140:M(i),this.setPair(i,BigInt.asUintN(64,this.pair(i))>>BigInt(h&63));break;case 20:u[i]&=u[a],this.cc=u[i]?1:0;break;case 84:u[i]&=R(h),this.cc=u[i]?1:0;break;case 22:u[i]|=u[a],this.cc=u[i]?1:0;break;case 86:u[i]|=R(h),this.cc=u[i]?1:0;break;case 23:u[i]^=u[a],this.cc=u[i]?1:0;break;case 87:u[i]^=R(h),this.cc=u[i]?1:0;break;case 21:this.cc=this.compare(u[i]>>>0,u[a]>>>0);break;case 85:this.cc=this.compare(u[i]>>>0,R(h)>>>0);break;case 148:this.immediate(h,(x)=>x&l);break;case 150:this.immediate(h,(x)=>x|l);break;case 151:this.immediate(h,(x)=>x^l);break;case 146:this.write8(h,l);break;case 149:this.cc=this.compare(this.read8(h),l);break;case 145:{let x=this.read8(h)&l;this.cc=x===0?0:x===l?3:1;break}case 147:{let x=this.read8(h);this.cc=x>>7,this.write8(h,255);break}case 7:if(a&&this.taken(i))this.branch(u[a]);break;case 71:if(this.taken(i))this.branch(h);break;case 5:{let x=u[a];if(u[i]=this.linkInformation(),a)this.branch(x);break}case 69:u[i]=this.linkInformation(),this.branch(h);break;case 6:{let x=u[a];if(u[i]=u[i]-1|0,a&&u[i]!==0)this.branch(x);break}case 70:if(u[i]=u[i]-1|0,u[i]!==0)this.branch(h);break;case 134:case 135:{let x=u[a],C=u[a|1];if(u[i]=u[i]+x|0,n===134?u[i]>C:u[i]<=C)this.branch(h);break}case 68:{if(h&1)throw new H(6);if(this.read8(h)===68)throw new H(3);this.executing=!0;try{this.execute(h,i?u[i]&255:0,!0)}finally{this.executing=!1}break}case 10:this.supervisor(l);break;case 4:this.cc=u[i]>>28&3,this.programMask=u[i]>>24&15;break;case 210:{let[x,C,O]=this.ss1(e,l);for(let w=0;w<O;w++)this.memory[x+w]=this.memory[C+w];break}case 209:case 211:{let[x,C,O]=this.ss1(e,l),w=n===209?240:15;for(let y=0;y<O;y++)this.memory[x+y]=this.memory[x+y]&w|this.memory[C+y]&~w&255;break}case 212:case 214:case 215:{let[x,C,O]=this.ss1(e,l),w=0;for(let y=0;y<O;y++){let P=this.memory[x+y],X=this.memory[C+y],I=n===212?P&X:n===214?P|X:P^X;this.memory[x+y]=I,w|=I}this.cc=w?1:0;break}case 213:{let[x,C,O]=this.ss1(e,l);this.cc=0;for(let w=0;w<O;w++){let y=this.memory[x+w]-this.memory[C+w];if(y){this.cc=y<0?1:2;break}}break}case 220:{let[x,C,O]=this.ss1(e,l);for(let w=0;w<O;w++)this.memory[x+w]=this.read8(C+this.memory[x+w]);break}case 221:{let[x,C,O]=this.ss1(e,l);this.cc=0;for(let w=0;w<O;w++){let y=this.read8(C+this.memory[x+w]);if(y){u[1]=u[1]&4278190080|x+w,u[2]=u[2]&-256|y,this.cc=w===O-1?2:1;break}}break}case 222:case 223:this.edit(e,l,n===223);break;case 250:case 251:case 248:{let[x,C,O,w]=this.ss2(e,l),y=this.readPacked(O,w),P=n===248?0n:this.readPacked(x,C),X=n===251?P-y:P+y,I=this.writePacked(x,C,X);if(this.cc=I?3:X===0n?0:X<0n?1:2,I&&this.programMask&4)throw new H(10);break}case 249:{let[x,C,O,w]=this.ss2(e,l),y=this.readPacked(x,C),P=this.readPacked(O,w);this.cc=y===P?0:y<P?1:2;break}case 252:{let[x,C,O,w]=this.ss2(e,l);if(w>8||w>=C)throw new H(6);let y=this.readPacked(O,w),P=this.readPacked(x,C);for(let X=0;X<w;X++)if(this.memory[x+X])throw new H(7);this.writePacked(x,C,P*y);break}case 253:{let[x,C,O,w]=this.ss2(e,l);if(w>8||w>=C)throw new H(6);let y=this.readPacked(O,w),P=this.readPacked(x,C);if(y===0n)throw new H(11);let X=P/y,I=P%y;if((X<0n?-X:X)>=10n**BigInt(2*(C-w)-1))throw new H(11);let z=(this.memory[x+C-1]&15)===11||(this.memory[x+C-1]&15)===13,We=(this.memory[O+w-1]&15)===11||(this.memory[O+w-1]&15)===13;this.writePacked(x,C-w,X,z!==We),this.writePacked(x+C-w,w,I,z);break}case 242:{let[x,C,O,w]=this.ss2(e,l),y=Array.from(this.memory.subarray(O,O+w)),P=y[w-1],X=[];for(let I=w-2;I>=0;I--)X.push(y[I]&15);this.memory[x+C-1]=(P&15)<<4|P>>4;for(let I=C-2,z=0;I>=0;I--,z+=2)this.memory[x+I]=(X[z+1]??0)<<4|(X[z]??0);break}case 243:{let[x,C,O,w]=this.ss2(e,l),y=Array.from(this.memory.subarray(O,O+w)),P=y[w-1],X=[];for(let I=w-2;I>=0;I--)X.push(y[I]&15,y[I]>>4);this.memory[x+C-1]=(P&15)<<4|P>>4;for(let I=C-2,z=0;I>=0;I--,z++)this.memory[x+I]=240|(X[z]??0);break}case 241:{let[x,C,O,w]=this.ss2(e,l),y=this.memory[x+C-1]&15,P=[];for(let I=w-1;I>=0;I--)P.push(this.memory[O+I]&15,this.memory[O+I]>>4);let X=[y,...P];for(let I=C-1,z=0;I>=0;I--,z+=2)this.memory[x+I]=(X[z+1]??0)<<4|(X[z]??0);break}default:if(r.registers==="F")this.floating(n,i,a,h,Z);else throw new H(1)}}taken(e){return(e&8>>this.cc)!==0}branch(e){this.address=e&16777215}linkInformation(){return(this.ilc&3)<<30|this.cc<<28|this.programMask<<24|this.address}sign(e){return e===0?0:e<0?1:2}compare(e,t){return e===t?0:e<t?1:2}overflow(){if(this.cc=3,this.programMask&8)throw new H(8)}loadComplement(e,t){if(this.gpr[e]=t|0,t>=xe)this.overflow();else this.cc=this.sign(this.gpr[e])}add(e,t,s=!1){let n=s?this.gpr[e]-t:this.gpr[e]+t;if(this.gpr[e]=n|0,n>=xe||n<-xe)this.overflow();else this.cc=this.sign(n)}addLogical(e,t,s=!1){let n=this.gpr[e]>>>0,r=s?n+(~t>>>0)+1:n+(t>>>0),d=r>>>0;this.gpr[e]=d|0,this.cc=(d?1:0)|(r>4294967295?2:0)}pair(e){return BigInt(this.gpr[e])<<32n|BigInt(this.gpr[e+1]>>>0)}setPair(e,t){this.gpr[e]=Number(BigInt.asIntN(32,t>>32n)),this.gpr[e+1]=Number(BigInt.asIntN(32,t))}multiply(e,t){this.setPair(e,BigInt(this.gpr[e+1])*BigInt(t))}divide(e,t){if(t===0)throw new H(9);let s=this.pair(e),n=s/BigInt(t);if(n>=BigInt(xe)||n<-BigInt(xe))throw new H(9);this.gpr[e]=Number(s%BigInt(t)),this.gpr[e+1]=Number(n)}shiftLeftArithmetic(e,t,s){let n=s?64n:32n,r=s?this.pair(e):BigInt(this.gpr[e]),d=r<<BigInt(t),o=1n<<n-1n,l=d>=o||d<-o,i=d&o-1n,a=r<0n?i-o:i;if(s)this.setPair(e,a);else this.gpr[e]=Number(a);if(l)this.overflow();else this.cc=a===0n?0:a<0n?1:2}immediate(e,t){let s=t(this.read8(e))&255;this.write8(e,s),this.cc=s?1:0}ss1(e,t){let s=this.memory,n=(l)=>{let i=s[e+l]<<8|s[e+l+1];return(i>>12?this.gpr[i>>12]:0)+(i&4095)&16777215},r=t+1,d=n(2),o=n(4);if(this.check(d,r),s[e]!==220&&s[e]!==221)this.check(o,r);return[d,o,r]}ss2(e,t){let s=this.memory,n=(i)=>{let a=s[e+i]<<8|s[e+i+1];return(a>>12?this.gpr[a>>12]:0)+(a&4095)&16777215},r=(t>>4)+1,d=(t&15)+1,o=n(2),l=n(4);return this.check(o,r),this.check(l,d),[o,r,l,d]}readPacked(e,t){this.check(e,t);let s=0n;for(let n=0;n<t;n++){let r=this.memory[e+n],d=r>>4,o=r&15;if(d>9)throw new H(7);if(s=s*10n+BigInt(d),n<t-1){if(o>9)throw new H(7);s=s*10n+BigInt(o)}else if(o<10)throw new H(7);else if(o===11||o===13)s=-s}return s}writePacked(e,t,s,n=s<0n){this.check(e,t);let r=s<0n?-s:s,d=10n**BigInt(2*t-1),o=r>=d;r%=d;let i=[n&&(r!==0n||o)?13:12];for(let a=0;a<2*t-1;a++)i.push(Number(r%10n)),r/=10n;for(let a=0;a<t;a++)this.memory[e+t-1-a]=i[2*a+1]<<4|i[2*a];return o}edit(e,t,s){let[n,r,d]=this.ss1(e,t),o=this.memory,l=o[n],i=!1,a=!0,u=r,f=!1;for(let b=0;b<d;b++){let h=o[n+b],R;if(h===32||h===33){let T=this.read8(u),M=f?T&15:T>>4;if(M>9)throw new H(7);if(M)a=!1;if(i||M){if(!i&&s)this.gpr[1]=this.gpr[1]&4278190080|n+b;R=240|M,i=!0}else if(R=l,h===33)i=!0;if(f)f=!1,u++;else if((T&15)>9){let Z=T&15;if(Z!==11&&Z!==13)i=!1;u++}else f=!0}else if(h===34)R=l,i=!1,a=!0;else R=i?h:l;o[n+b]=R}this.cc=a?0:i?1:2}floating(e,t,s,n,r){let d=e<64,o=(e&240)===32||(e&240)===96,l=e&15,i=r(t),a=0xffffffff00000000n,u=()=>{if(d){let R=this.fpr[r(s)];return o?R:R&a}if(o)return this.aligned(n,8),this.read64(n);return this.aligned(n,4),BigInt(this.read32(n)>>>0)<<32n},f=(R)=>{this.fpr[i]=o?R:R&a|this.fpr[i]&0xffffffffn},b=()=>o?this.fpr[i]:this.fpr[i]&a,h=(R)=>{let{sign:T,fraction:M}=de(R);return M===0n?0:T?1:2};if(!d&&l===0){if(o)this.aligned(n,8),this.write64(n,this.fpr[i]);else this.aligned(n,4),this.write32(n,Number(this.fpr[i]>>32n)|0);return}switch(l){case 0:{let R=u();f(R&~(1n<<63n)),this.cc=h(R)?2:0;break}case 1:{let R=u();f(R|1n<<63n),this.cc=h(R)?1:0;break}case 2:{let R=u();f(R),this.cc=h(R);break}case 3:{let R=u()^1n<<63n;f(R),this.cc=h(R);break}case 4:f(this.halve(u(),o));break;case 8:f(u());break;case 9:this.cc=this.fpAdd(b(),u(),o,!0,!0,!0).cc;break;case 10:case 11:case 14:case 15:{let{value:R,cc:T}=this.fpAdd(b(),u(),o,l<14,l===11||l===15,!1);f(R),this.cc=T;break}case 12:{let R=this.fpMultiply(b(),u(),o);this.fpr[i]=R;break}case 13:f(this.fpDivide(b(),u(),o));break;default:throw new H(1)}this.raisePending()}fpResult(e,t,s,n,r){if(s===0n){if(this.programMask&1)this.fpPending=14;return 0n}if(r)while(s>>56n===0n)s<<=4n,t--;if(s>>=4n,!n)s&=0xffffff00000000n;if(!r&&s===0n){if(this.programMask&1)this.fpPending=14;return 0n}if(t>127)return this.fpPending=12,ve({sign:e,exponent:t&127,fraction:s});if(t<0){if(this.programMask&2)return this.fpPending=13,ve({sign:e,exponent:t&127,fraction:s});return 0n}return ve({sign:e,exponent:t,fraction:s})}fpPending=0;raisePending(){let e=this.fpPending;if(this.fpPending=0,e)throw new H(e)}fpAdd(e,t,s,n,r,d){let o=de(e),l=de(t),i=o.fraction<<4n,a=l.fraction<<4n,u=Math.max(o.exponent,l.exponent),f=(Z,x)=>{if(x>15)return 0n;let C=Z>>BigInt(4*x);if(!s)C&=~((1n<<32n)-1n);return C};i=f(i,u-o.exponent),a=f(a,u-l.exponent);let b=r?1-l.sign:l.sign,h=(o.sign?-i:i)+(b?-a:a),R=h<0n?1:0;if(h<0n)h=-h;if(h>ht)h>>=4n,u++;if(d)return{value:0n,cc:h===0n?0:R?1:2};let T=this.fpResult(R,u,h,s,n),M=de(T).fraction===0n?0:R?1:2;return{value:T,cc:M}}prenormalize(e){let{sign:t,exponent:s,fraction:n}=de(e);if(n===0n)return;while(n>>52n===0n)n<<=4n,s--;return{sign:t,exponent:s,fraction:n}}fpMultiply(e,t,s){let n=this.prenormalize(e),r=this.prenormalize(t);if(!n||!r)return 0n;let o=n.fraction*r.fraction>>52n&ht;return this.fpResult(n.sign^r.sign,n.exponent+r.exponent-64,o,!0,!0)}fpDivide(e,t,s){let n=this.prenormalize(t);if(!n)throw new H(15);let r=this.prenormalize(e);if(!r)return 0n;let d=r.exponent-n.exponent+64,o=(r.fraction<<60n)/n.fraction;if(o>ht)o>>=4n,d++;return this.fpResult(r.sign^n.sign,d,o,s,!0)}halve(e,t){let{sign:s,exponent:n,fraction:r}=de(e);return this.fpResult(s,n,r<<4n>>1n,t,!0)}supervisor(e){let t=this.gpr;switch(e){case 3:this.outcome={kind:"exit",returnCode:t[15]};return;case 13:{let s=t[1]&16777215,n=s>>12&4095,r=s&4095;throw new he(n?`S${U(n,3)}`:`U${String(r).padStart(4,"0")}`,"requested by the program")}case 19:case 20:{for(let s=t[1]&16777215;;s+=4){let n=this.read32(s),r=n&16777215;if(this.aligned(r,4),this.check(r,96),e===19){let d=(n>>24&15)===15,o=this.read16(r+82);if(o<1||o>32760)throw new he("S013",`invalid LRECL ${o} in DCB at ${U(r,6)}`);this.dataSets.set(r,{output:d,lrecl:o,asa:(this.read8(r+36)&4)!==0}),this.write32(r+48,268435456|(d?nn:tn))}else this.dataSets.delete(r),this.write32(r+48,0);if(n<0)break}t[15]=0;return}case 35:{let s=t[1]&16777215,n=this.read16(s)-4;this.check(s+4,Math.max(n,0)),this.options.writeLine?.(Le(this.memory.subarray(s+4,s+4+n)));return}case 250:{let s=t[1]&16777215,n=this.dataSets.get(s);if(!n||n.output)throw new he("S001",`GET for a DCB not open for input at ${U(s,6)}`);let r=t[0]&16777215;this.check(r,n.lrecl);let d=this.options.readLine?.();if(d===void 0){let l=this.read32(s+32)&16777215;if(!l)throw new he("S337","end of data with no EODAD routine");this.branch(l);return}let o=Bt(d).slice(0,n.lrecl);while(o.length<n.lrecl)o.push(64);this.memory.set(o,r),t[1]=r;return}case 251:{let s=t[1]&16777215,n=this.dataSets.get(s);if(!n||!n.output)throw new he("S001",`PUT for a DCB not open for output at ${U(s,6)}`);let r=t[0]&16777215;this.check(r,n.lrecl),this.options.writeRecord?.(this.memory.slice(r,r+n.lrecl));let d=Array.from(this.memory.subarray(r,r+n.lrecl));if(n.asa){let o=d[0];if(d=d.slice(1),o===240)this.options.writeLine?.("");else if(o===96)this.options.writeLine?.(""),this.options.writeLine?.("")}this.options.writeLine?.(Le(d.map((o)=>o===0?64:o)).trimEnd());return}default:throw new he(`S0${U(e&255,2)}`.slice(0,4),`unsupported supervisor call SVC ${e}`)}}}var rn=`* Add 17 and 23 and store the result, 40, in RESULT.
ADDTWO   START 0
         BALR  1,0
         USING *,1
         L     0,FIRST
         A     0,SECOND
         ST    0,RESULT
         SR    15,15
         BR    14
FIRST    DC    F'17'
SECOND   DC    F'23'
RESULT   DS    F
         END   ADDTWO
`;var sn=`* Example 4.35 from the book: y = (a - b*c) / e with a = 1000, b = 5,
* c = 4 and e = 25. The quotient 39 is stored at Y; the remainder 5 is
* left in register 2. Registers after each instruction are shown in
* decimal as in the book. A return to the caller is added at the end.
EXPR     START 0
         BALR  12,0
         USING *,12
         L     2,A                R2 = +1000
         L     5,B                R5 = +5
         M     4,C                R4:R5 = +20
         SR    2,5                R2 = +980
         SRDA  2,32               R2:R3 = +980
         D     2,E                R2 = +5 (remainder), R3 = +39
         ST    3,Y
         SR    15,15
         BR    14
A        DC    F'1E3'             a = 1000
B        DC    F'5'               b = 5
C        DC    F'4'               c = 4
E        DC    F'25'              e = 25
Y        DS    F                  result
         END   EXPR
`;var on=`* Print a table of n! for n = 1 to 12 (13! does not fit in a word).
* Fixed-point multiply builds the product; CVD and ED format it.
FACT     START 0
         SAVE  (14,12)
         BALR  12,0
         USING *,12
         ST    13,SAVE+4          chain the save areas
         LA    13,SAVE
         OPEN  (PRINT,(OUTPUT))
         LA    2,1                n
         LA    5,1                n! in the odd register of 4-5
LOOP     MR    4,2                R4:R5 = (n-1)! * n
         CVD   2,DWORD
         MVC   OUTN,PATN
         ED    OUTN,DWORD+6       last 2 bytes: 3 digits of n
         CVD   5,DWORD
         MVC   OUTV,PATV
         ED    OUTV,DWORD         all 15 digits of n!
         PUT   PRINT,LINE
         LA    2,1(,2)
         C     2,=F'12'
         BNH   LOOP
         CLOSE (PRINT)
         L     13,SAVE+4
         RETURN (14,12),RC=0
PRINT    DCB   DDNAME=SYSPRINT,MACRF=(PM),RECFM=FB,LRECL=80
SAVE     DS    18F
DWORD    DS    D
LINE     DS    0CL80
OUTN     DS    CL4
         DC    C'! ='
OUTV     DS    CL16
         DC    CL57' '
PATN     DC    X'40202120'
PATV     DC    X'40',13X'20',X'2120'
         END   FACT
`;var an=`* Greatest common divisor in a subroutine with the standard ОС ЕС
* linkage (chapter 8): R1 points to a parameter list of addresses whose
* last entry has the high bit set, R13 to the caller's save area, R14 is
* the return address and R15 the entry point.
GCDMAIN  START 0
         SAVE  (14,12)
         BALR  12,0
         USING *,12
         ST    13,SAVE+4
         LA    13,SAVE
         OPEN  (PRINT,(OUTPUT))
         LA    5,PAIRS
CALL     MVC   X(8),0(5)          next pair
         LA    1,PARMS
         L     15,=A(GCD)
         BALR  14,15              CALL GCD,(X,Y,RESULT)
         L     2,X
         CVD   2,DWORD
         MVC   OUTX,PATTERN
         ED    OUTX,DWORD+5
         L     2,Y
         CVD   2,DWORD
         MVC   OUTY,PATTERN
         ED    OUTY,DWORD+5
         L     2,RESULT
         CVD   2,DWORD
         MVC   OUTR,PATTERN
         ED    OUTR,DWORD+5
         PUT   PRINT,LINE
         LA    5,8(,5)
         CLC   0(4,5),=F'0'       a zero ends the table
         BNE   CALL
         CLOSE (PRINT)
         L     13,SAVE+4
         RETURN (14,12),RC=0
PARMS    DC    A(X,Y)
         DC    X'80',AL3(RESULT)  high bit marks the last parameter
X        DS    F
Y        DS    F
RESULT   DS    F
PAIRS    DC    F'48,180'
         DC    F'1071,462'
         DC    F'17,5'
         DC    F'1981,0'
         DC    F'0'
PRINT    DCB   DDNAME=SYSPRINT,MACRF=(PM),RECFM=FB,LRECL=80
SAVE     DS    18F
DWORD    DS    D
LINE     DS    0CL80
         DC    C'НОД('
OUTX     DS    CL6
         DC    C','
OUTY     DS    CL6
         DC    C') ='
OUTR     DS    CL6
         DC    CL55' '
PATTERN  DC    X'402020202120'
         LTORG
*
* GCD: Euclid's algorithm with DR, which leaves the remainder in R8.
*
GCD      SAVE  (14,12)
         LR    11,15
         USING GCD,11
         ST    13,GCDSAVE+4
         LA    13,GCDSAVE
         LM    2,4,0(1)           addresses of X, Y and RESULT
         L     5,0(,2)            x
         L     6,0(,3)            y
EUCLID   LTR   6,6
         BZ    FOUND
         LR    8,5
         SRDA  8,32               R8:R9 = x
         DR    8,6                R8 = x mod y
         LR    5,6
         LR    6,8
         B     EUCLID
FOUND    ST    5,0(,4)
         L     13,GCDSAVE+4
         RETURN (14,12),RC=0
GCDSAVE  DS    18F
         END   GCDMAIN
`;var cn=`* Print "Hello, EC!" through the output spool (book, figure 11.4).
HELLO    START 0
         SAVE  (14,12)
         BALR  12,0
         USING *,12
         LA    11,SAVEAREA
         ST    13,4(11)
         ST    11,8(13)
         LR    13,11
         OPEN  (OUTDCB,(OUTPUT))
         PUT   OUTDCB,LINE
         CLOSE (OUTDCB)
         L     13,4(13)
         LM    14,12,12(13)
         SR    15,15
         BR    14
OUTDCB   DCB   DSORG=PS,MACRF=(PM),RECFM=FB,LRECL=128,                 X
               BLKSIZE=128,DDNAME=OUT
LINE     DC    CL128'Hello, EC!'
SAVEAREA DS    18F
         END   HELLO
`;var ln=`* Invoice: read item cards, compute amounts in packed decimal and print
* them with a grand total (chapter 5). Card layout:
*   columns  1-20  item name
*   columns 21-25  quantity, 5 digits
*   columns 27-34  price in kopecks, 8 digits
INVOICE  START 0
         SAVE  (14,12)
         BALR  12,0
         USING *,12
         ST    13,SAVE+4
         LA    13,SAVE
         OPEN  (CARDS,(INPUT),PRINT,(OUTPUT))
         PUT   PRINT,HEADER
         ZAP   TOTAL,=P'0'
READ     GET   CARDS,CARD
         PACK  QTY,CQTY           zoned digits to packed
         PACK  PRICE,CPRICE
         ZAP   AMOUNT,PRICE
         MP    AMOUNT,QTY         amount = price * quantity
         AP    TOTAL,AMOUNT
         MVC   PNAME,CNAME
         MVC   PQTY,PATQTY
         ED    PQTY,QTY
         MVC   PPRICE,PATPRICE
         ED    PPRICE,PRICE
         MVC   PAMOUNT,PATSUM
         ED    PAMOUNT,AMOUNT+2   last 11 digits
         PUT   PRINT,LINE
         B     READ
EOF      MVC   LINE,BLANKS
         MVC   PNAME(5),=C'ИТОГО'
         MVC   PAMOUNT,PATSUM
         ED    PAMOUNT,TOTAL+2
         PUT   PRINT,LINE
         CLOSE (CARDS,,PRINT)
         L     13,SAVE+4
         RETURN (14,12),RC=0
CARDS    DCB   DDNAME=SYSIN,MACRF=(GM),RECFM=FB,LRECL=80,EODAD=EOF
PRINT    DCB   DDNAME=SYSPRINT,MACRF=(PM),RECFM=FB,LRECL=80
SAVE     DS    18F
TOTAL    DS    PL8
AMOUNT   DS    PL8
PRICE    DS    PL5
QTY      DS    PL3
CARD     DS    0CL80
CNAME    DS    CL20
CQTY     DS    CL5
         DS    CL1
CPRICE   DS    CL8
         DS    CL46
HEADER   DC    CL20'НАИМЕНОВАНИЕ',CL6'КОЛ-ВО',CL13'         ЦЕНА'
         DC    CL15'          СУММА',CL26' '
LINE     DS    0CL80
PNAME    DC    CL20' '
PQTY     DS    CL6
PPRICE   DS    CL13
PAMOUNT  DS    CL15
         DC    CL26' '
BLANKS   DC    CL80' '
* Edit patterns: X'20' selects a digit, X'21' also starts significance,
* message characters print only after significance (space, comma).
PATQTY   DC    X'402020202120'
PATPRICE DC    X'402040202020402021206B2020'
PATSUM   DC    X'4020202040202020402021206B2020'
         END   INVOICE
`;var dn=`Тетрадь 48 листов   00120 00004550
Карандаш простой    00300 00000990
Ручка шариковая     00075 00002500
Калькулятор МК-61   00002 00085000
Ластик              01000 00000325
`;var un=`* Bubble sort of a table of fullwords (chapter 8). BXLE steps an index
* register through the table: R6 holds the increment and R7 the limit.
* Each pass swaps neighbours out of order until a pass swaps nothing.
SORT     START 0
         SAVE  (14,12)
         BALR  12,0
         USING *,12
         ST    13,SAVE+4
         LA    13,SAVE
         OPEN  (PRINT,(OUTPUT))
         BAL   10,SHOW            print the table before sorting
         LA    6,4                increment
         LA    7,TABLE+4*(N-2)    last element with a right neighbour
PASS     SR    8,8                no swaps yet
         LA    5,TABLE
COMPARE  L     2,0(,5)
         L     3,4(,5)
         CR    2,3
         BNH   INORDER
         ST    3,0(,5)            swap the pair
         ST    2,4(,5)
         LA    8,1
INORDER  BXLE  5,6,COMPARE
         LTR   8,8
         BNZ   PASS
         BAL   10,SHOW            print the sorted table
         CLOSE (PRINT)
         L     13,SAVE+4
         RETURN (14,12),RC=0
* Format the table into LINE, 7 characters per element.
SHOW     MVC   LINE,BLANKS
         LA    9,LINE
         LA    5,TABLE
         LA    6,4
         LA    7,TABLE+4*(N-1)
FORMAT   L     2,0(,5)
         CVD   2,DWORD
         MVC   0(7,9),PATTERN
         ED    0(7,9),DWORD+5     a minus prints only for negatives
         LA    9,7(,9)
         BXLE  5,6,FORMAT
         PUT   PRINT,LINE
         BR    10
TABLE    DC    F'31,-4,15,9,0,-27,1981,2,100,-1'
N        EQU   (*-TABLE)/4
PRINT    DCB   DDNAME=SYSPRINT,MACRF=(PM),RECFM=FB,LRECL=80
SAVE     DS    18F
DWORD    DS    D
LINE     DS    CL80
BLANKS   DC    CL80' '
PATTERN  DC    X'402020202120',C'-'
         END   SORT
`;var fn=`* Square roots by Newton's method in long floating point (chapter 6):
* x(k+1) = (x(k) + a / x(k)) / 2, stopping when x no longer changes.
* Integers become floating point by planting them in an unnormalized
* number with characteristic X'4E' and normalizing; the root goes back
* to an integer the same way, after scaling by 10**6.
SQRT     START 0
         SAVE  (14,12)
         BALR  12,0
         USING *,12
         ST    13,SAVE+4
         LA    13,SAVE
         OPEN  (PRINT,(OUTPUT))
         LA    6,4                BXLE increment
         LA    7,VALUES+4*(COUNT-1)  BXLE limit
         LA    5,VALUES
NEXT     L     2,0(,5)            a as an integer
         ST    2,FLOAT+4
         LD    0,FLOAT            X'4E000000 aaaaaaaa'
         AD    0,ZERO             normalize: F0 = a
         LDR   2,0                x = a
         LA    3,64               at most 64 iterations
ITERATE  LDR   4,0
         DDR   4,2                a / x
         ADR   4,2                x + a / x
         HDR   4,4                (x + a / x) / 2
         CDR   4,2
         LDR   2,4                LDR keeps the condition code
         BE    DONE
         BCT   3,ITERATE
DONE     MD    2,MILLION          x * 10**6
         AW    2,FLOAT0           unnormalize: integer in the low word
         STD   2,FLOAT
         L     3,FLOAT+4
         CVD   2,DWORD
         MVC   OUTA,PATA
         ED    OUTA,DWORD+5
         CVD   3,DWORD
         MVC   OUTX,PATX
         ED    OUTX,DWORD+3       last 9 digits
         PUT   PRINT,LINE
         BXLE  5,6,NEXT
         CLOSE (PRINT)
         L     13,SAVE+4
         RETURN (14,12),RC=0
VALUES   DC    F'2,3,10,144,1000,12345'
COUNT    EQU   (*-VALUES)/4
PRINT    DCB   DDNAME=SYSPRINT,MACRF=(PM),RECFM=FB,LRECL=80
SAVE     DS    18F
         DS    0D                 long operands: doubleword boundary
FLOAT0   DC    X'4E00000000000000'
FLOAT    DC    X'4E00000000000000'
ZERO     DC    D'0'
MILLION  DC    D'1E6'
DWORD    DS    D
LINE     DS    0CL80
         DC    C'SQRT('
OUTA     DS    CL6
         DC    C') ='
OUTX     DS    CL11
         DC    CL55' '
PATA     DC    X'402020202120'
PATX     DC    X'402021204B202020202020'
         END   SQRT
`;var hn=`* Add four signed fullwords using indexed addressing. RESULT gets 43.
SUMARRAY START 0
         BALR  1,0
         USING *,1
         SR    0,0                running total
         SR    15,15              byte offset into VALUES
LOOP     A     0,VALUES(15)
         LA    15,4(,15)
         C     15,LIMIT
         BL    LOOP
         ST    0,RESULT
         SR    15,15
         BR    14
VALUES   DC    F'17',F'23',F'-5',F'8'
LIMIT    DC    F'16'              4 times the element count
RESULT   DS    F
         END   SUMARRAY
`;var mn=`* Read text cards, print each in capitals and count its words
* (chapter 7). TR converts Latin and Cyrillic lower case through a
* 256-byte ДКОИ table built at run time; TRT, run by EX with the
* remaining length, finds where each word starts and ends.
UPPER    START 0
         SAVE  (14,12)
         BALR  12,0
         USING *,12
         ST    13,SAVE+4
         LA    13,SAVE
* Build the table: every code maps to itself, then patch lower case.
         SR    2,2
INIT     STC   2,TABLE(2)
         LA    2,1(,2)
         CH    2,=H'256'
         BL    INIT
         MVC   TABLE+X'81'(9),=C'ABCDEFGHI'
         MVC   TABLE+X'91'(9),=C'JKLMNOPQR'
         MVC   TABLE+X'A2'(8),=C'STUVWXYZ'
         MVC   TABLE+X'76'(3),=C'ЮАБ'
         MVC   TABLE+X'80'(1),=C'Ц'
         MVC   TABLE+X'8A'(6),=C'ДЕФГХИ'
         MVC   TABLE+X'90'(1),=C'Й'
         MVC   TABLE+X'9A'(6),=C'КЛМНОП'
         MVC   TABLE+X'A0'(1),=C'Я'
         MVC   TABLE+X'AA'(6),=C'РСТУЖВ'
         MVC   TABLE+X'B0'(7),=C'ЬЫЗШЭЩЧ'
         OPEN  (CARDS,(INPUT),PRINT,(OUTPUT))
READ     GET   CARDS,CARD
         TR    CARD,TABLE
         PUT   PRINT,CARD
* Count words: R3 scans the card, R5 is its end, R6 counts.
         LA    3,CARD
         LA    5,CARD+L'CARD
         SR    6,6
SCAN     LR    4,5
         SR    4,3                bytes left
         BNP   COUNTED
         BCTR  4,0                length code for EX
         EX    4,FINDWORD
         BZ    COUNTED            only blanks remain
         LA    6,1(,6)            a word starts at R1
         LR    3,1
         LR    4,5
         SR    4,3
         BCTR  4,0
         EX    4,FINDEND
         BZ    COUNTED            the word runs to the end
         LR    3,1
         B     SCAN
COUNTED  CVD   6,DWORD
         MVC   COUNT,PATTERN
         ED    COUNT,DWORD+6
         PUT   PRINT,REPORT
         B     READ
EOF      CLOSE (CARDS,,PRINT)
         L     13,SAVE+4
         RETURN (14,12),RC=0
FINDWORD TRT   0(0,3),NONBLANK    executed with the length in R4
FINDEND  TRT   0(0,3),BLANK
CARDS    DCB   DDNAME=SYSIN,MACRF=(GM),RECFM=FB,LRECL=80,EODAD=EOF
PRINT    DCB   DDNAME=SYSPRINT,MACRF=(PM),RECFM=FB,LRECL=80
SAVE     DS    18F
DWORD    DS    D
CARD     DS    CL80
REPORT   DS    0CL80
         DC    C'  СЛОВ:'
COUNT    DS    CL4
         DC    CL69' '
PATTERN  DC    X'40202120'
NONBLANK DC    256X'01'           stop on anything but a blank
         ORG   NONBLANK+C' '
         DC    X'00'
         ORG
BLANK    DC    256X'00'           stop on a blank
         ORG   BLANK+C' '
         DC    X'01'
         ORG
TABLE    DS    CL256
         END   UPPER
`;var pn=`Программирование на языке ассемблера ЕС ЭВМ
   hello,   world
Москва 1981
`;var En={hello:{name:"hello.asm",source:cn,input:""},addtwo:{name:"addtwo.asm",source:rn,input:""},sumarray:{name:"sumarray.asm",source:hn,input:""},expression:{name:"expression.asm",source:sn,input:""},factorial:{name:"factorial.asm",source:on,input:""},invoice:{name:"invoice.asm",source:ln,input:dn},sqrt:{name:"sqrt.asm",source:fn,input:""},upper:{name:"upper.asm",source:mn,input:pn},sort:{name:"sort.asm",source:un,input:""},gcd:{name:"gcd.asm",source:an,input:""}},v=(e)=>document.getElementById(e),F=v("source"),oe=v("file-name"),Qe=v("input"),Ue=v("output"),Et=v("run"),Rn=v("jump-error"),ze=v("diagnostic"),gn=v("run-status"),Rr=v("save-status"),je=v("tabs"),Rt=v("highlight"),St=v("line-numbers"),Ct=v("source-panel"),q=v("memory-scroll"),Je=v("memory-rows"),Sr=v("memory-view"),Lt=v("listing-view"),Sn=v("view-memory"),Cn=v("view-listing"),Ln=v("memory-jump"),wt=v("reset-memory"),bn=v("load-info"),Cr=v("psw"),Lr=v("cc"),wr=v("gpr"),Ar=v("fpr"),et=v("follow"),ye=v("address"),qe=v("examples"),Ke=v("theme"),Fe=v("close-tab-dialog"),wn="es-evm-playground.workspace.v1",Dr="es-evm-playground.theme",An="es-evm-playground.view",_e=!1;function Dn(e){document.documentElement.dataset.theme=e?"dark":"light",Ke.setAttribute("aria-pressed",String(e)),Ke.title=e?"Switch to light mode":"Switch to dark mode",Ke.firstElementChild.textContent=e?"☀︎":"☾",document.querySelector('meta[name="theme-color"]').content=getComputedStyle(document.documentElement).getPropertyValue("--page").trim()}function Tr(){try{let t=JSON.parse(localStorage.getItem(wn)??"null");if(t&&typeof t==="object"&&"tabs"in t&&"active"in t&&Array.isArray(t.tabs)){if(t.tabs.every((s)=>s&&["id","name","source","input"].every((n)=>typeof s[n]==="string"))&&t.tabs.some((s)=>s.id===t.active))return t}}catch{_e=!0}let e=["hello","invoice"].map((t)=>({id:crypto.randomUUID(),...En[t]}));return{tabs:e,active:e[0].id}}var W=Tr(),Re=()=>W.tabs.find((e)=>e.id===W.active),Q,j,Se=new Uint8Array(se),De,gt=me,Xe="Loaded program",ne,Tn,Be=new Map,tt=new Uint32Array(se),Ee=0,nt,Ie,bt;function He(){try{localStorage.setItem(wn,JSON.stringify(W)),_e=!1}catch{_e=!0}Rr.textContent=_e?"Browser storage unavailable":"Saved locally"}function yn(e,t){let s=e.trim()||"untitled.asm",n=new Set(W.tabs.filter((i)=>i.id!==t).map((i)=>i.name.toLowerCase()));if(!n.has(s.toLowerCase()))return s;let r=/\.[^.]+$/.exec(s),d=r&&r.index>0?s.slice(0,r.index):s,o=d===s?"":r[0],l=1;while(n.has(`${d}_${l}${o}`.toLowerCase()))l++;return`${d}_${l}${o}`}function $n(){je.replaceChildren(...W.tabs.map((n)=>{let r=document.createElement("div");r.className=n.id===W.active?"tab-item active":"tab-item",r.role="presentation";let d=document.createElement("button");d.className="tab",d.id="tab-"+n.id,d.type="button",d.role="tab",d.setAttribute("aria-controls","source-panel"),d.setAttribute("aria-selected",String(n.id===W.active)),d.tabIndex=n.id===W.active?0:-1,d.textContent=n.name,d.addEventListener("click",()=>Ve(n)),d.addEventListener("keydown",(l)=>{if(!["ArrowLeft","ArrowRight","Home","End"].includes(l.key))return;l.preventDefault();let i=W.tabs.indexOf(n),a=W.tabs.length,u=l.key==="Home"?0:l.key==="End"?a-1:(i+(l.key==="ArrowRight"?1:-1)+a)%a;Ve(W.tabs[u]),v("tab-"+W.active).focus()});let o=document.createElement("button");return o.type="button",o.id="close-"+n.id,o.className="close-tab",o.textContent="×",o.setAttribute("aria-label",`Close ${n.name}`),o.addEventListener("click",()=>{bt=n,Fe.returnValue="",v("close-tab-message").textContent=`Close ${n.name} and remove its saved contents from this browser?`,Fe.showModal()}),r.append(d,o),r})),Ct.setAttribute("aria-labelledby","tab-"+W.active);let e=v("tab-"+W.active),t=je.getBoundingClientRect(),s=e.parentElement.getBoundingClientRect();if(s.left<t.left)je.scrollLeft+=s.left-t.left;if(s.right>t.right)je.scrollLeft+=s.right-t.right}function Pe(){ne?.terminate(),ne=void 0,window.clearTimeout(Tn)}function Te(e,t=!1){gn.textContent=e,gn.dataset.kind=t?"error":"",Et.disabled=!Q||Boolean(ne),wt.disabled=Boolean(ne)}function Ve(e){Pe(),W.active=e.id,F.value=e.source,F.setSelectionRange(0,0),F.scrollTop=F.scrollLeft=0,oe.value=e.name,Qe.value=e.input,Ue.textContent="",$n(),Mn(!0),Te("Ready"),He()}function At(e){let t={id:crypto.randomUUID(),name:yn(e?.name??"untitled.asm"),source:e?.source??"",input:e?.input??""};if(W.tabs.push(t),Ve(t),!e)oe.focus(),oe.select()}Fe.addEventListener("close",()=>{let e=bt;if(bt=void 0,!e||Fe.returnValue!=="close")return;let t=W.tabs.indexOf(e);if(t<0)return;if(W.tabs.splice(t,1),!W.tabs.length){At();return}if(W.active===e.id)Ve(W.tabs[Math.min(t,W.tabs.length-1)]);else $n(),He();v("tab-"+W.active).focus()});function ie(e,t){let s=document.createElement("span");return s.className=t,s.textContent=e,s}var pt=/([LTKNIS]'(?=[A-Z$#@_]))|((?:\d*[A-Z]{1,2}(?:L\d+)?)?'(?:[^']|'')*'?)|([A-Z$#@_][A-Z0-9$#@_]*)|(\d+)|(=)|(\*)|( )|([^])/giy,yr=new Set(["LTORG","EJECT","YREGS"]);function $r(e){let t=e.toUpperCase();if(ge.has(t)||we.has(t))return"mnemonic";if(_t.has(t))return"directive";if(Oe.has(t))return"macro";return""}function kr(e,t,s){let n=document.createElement("div");if(n.className="code-line",t===j?.line)n.classList.add("error-line");let r=e.slice(0,71),d=e.slice(71,72),o=e.slice(72),l=t===j?.line?j.column:0,i=[],a=(f,b)=>{if(f)i.push([f,b])};if(!s&&/^(\*|\.\*)/.test(r))a(r,"comment");else{let f=0;if(!s){let h=/^[^ ]*/.exec(r)[0];a(h,"label"),f=h.length;let R=/^ */.exec(r.slice(f))[0];a(R,""),f+=R.length;let T=/^[^ ]*/.exec(r.slice(f))[0];if(a(T,$r(T)),f+=T.length,yr.has(T.toUpperCase()))a(r.slice(f),"comment"),f=r.length;let M=/^ */.exec(r.slice(f))[0];a(M,""),f+=M.length}else{let h=/^ */.exec(r)[0];a(h,""),f=h.length}pt.lastIndex=f;let b;while(f<r.length&&(b=pt.exec(r))){if(b[7])break;let[h]=b,R=b[1]||b[6]?"indirect":b[2]?"string":b[4]||b[5]?"literal":"";a(h,R),f=pt.lastIndex}a(r.slice(f),"comment")}a(d,"continuation"),a(o,"comment");let u=1;for(let[f,b]of i){let R=l>=u&&l<u+f.length?`${b} error-token`.trim():b;n.append(R?ie(f,R):document.createTextNode(f)),u+=f.length}return[n,d!==""&&d!==" "]}function st(){Rt.style.transform=`translate(${-F.scrollLeft}px, ${-F.scrollTop}px)`,St.style.transform=`translateY(${-F.scrollTop}px)`}function Nr(){let e=F.value.split(`
`),t=document.createDocumentFragment(),s=document.createDocumentFragment(),n=!1;for(let r=0;r<e.length;r++){let[d,o]=kr(e[r],r+1,n);n=o,t.append(d);let l=document.createElement("div");if(l.textContent=String(r+1),r+1===j?.line)l.className="error-line";s.append(l)}St.replaceChildren(s),Rt.replaceChildren(t),st()}function xn(e,t){Rt.children[e-1]?.classList.toggle("linked-line",t),St.children[e-1]?.classList.toggle("linked-line",t)}function kn(){for(let e of Je.querySelectorAll(".linked-byte"))e.classList.remove("linked-byte");if(!Ee)return;for(let e of Je.querySelectorAll(`[data-source-line="${Ee}"]`))e.classList.add("linked-byte")}var Dt=()=>parseFloat(getComputedStyle(Je).getPropertyValue("--row"));function Ge(e,t){let s=et.checked?Be.get(e):void 0,n=s?e:0;if(n===Ee)return;if(xn(Ee,!1),Ee=n,xn(Ee,!0),kn(),!s)return;if(t==="source"){let r=Dt(),d=Math.floor(s.address/16)*r,o=(Math.floor((s.address+s.length-1)/16)+1)*r;if(d<q.scrollTop||o>q.scrollTop+q.clientHeight)q.scrollTop=d<q.scrollTop||o-d>q.clientHeight?d:o-q.clientHeight,pe()}else{let r=getComputedStyle(F),d=parseFloat(r.lineHeight),o=parseFloat(r.paddingTop)+(e-1)*d;if(o<F.scrollTop||o+d>F.scrollTop+F.clientHeight)F.scrollTop=Math.max(0,o-F.clientHeight/2),st()}}function Nn(){if(nt===void 0)return;let e=getComputedStyle(F),t=nt-F.getBoundingClientRect().top+F.scrollTop-parseFloat(e.paddingTop);Ge(Math.floor(t/parseFloat(e.lineHeight))+1,"source")}function vn(){if(!Ie)return;let t=document.elementFromPoint(Ie.x,Ie.y)?.closest("[data-source-line]");Ge(Number(t?.dataset.sourceLine??0),"hex")}function Tt(){let e=F.value.slice(0,F.selectionStart);v("cursor").textContent=`Ln ${e.split(`
`).length}, Col ${e.length-e.lastIndexOf(`
`)}`}function vr(e){let t=Pt(BigInt("0x"+e));if(t===0)return"0";return Math.abs(t)>=0.0001&&Math.abs(t)<10000000000?String(Number(t.toPrecision(10))):t.toExponential(6)}function rt(e){let t=Q?.cpu;Cr.textContent=e?e.psw:"—",Lr.textContent=e?String(e.cc):"—",wr.replaceChildren(...Array.from({length:16},(s,n)=>{let r=e?.gpr[n],d=document.createElement("span");d.append(ie(`R${String(n).padEnd(2)} `,"cpu-name"));let o=ie(r===void 0?"--------":U(r,8),"");if(r!==void 0&&t&&e!==t&&r!==t.gpr[n])o.className="changed";if(d.append(o),r!==void 0)d.title=`R${n} = ${r.toLocaleString()}`;return d})),Ar.replaceChildren(...Array.from({length:4},(s,n)=>{let r=e?.fpr[n],d=document.createElement("span");d.append(ie(`F${n*2} `,"cpu-name"));let o=ie(r?`${r.slice(0,8)} ${r.slice(8)}`:"-------- --------","");if(r&&t&&e!==t&&r!==t.fpr[n])o.className="changed";if(d.append(o),r)d.append(ie(` ≈ ${vr(r)}`,"cpu-name"));return d}))}var Mr=(e)=>e>=64&&Ne[e]||(e===64?" ":".");function pe(){let e=Dt(),t=Math.max(0,Math.floor(q.scrollTop/e)-2),s=Math.min(se/16,t+Math.ceil(q.clientHeight/e)+5),n=document.createDocumentFragment();for(let r=t;r<s;r++){let d=r*16,o=document.createElement("div");if(o.className="memory-row",o.style.top=`${r*e}px`,gt>=d&&gt<d+16)o.classList.add("selected");let l=document.createElement("span");l.textContent=U(d,6);let i=document.createElement("span"),a="";for(let f=0;f<16;f++){let b=d+f,h=Se[b];if(f)i.append(" ");let R=Q&&h!==Q.memory[b],T=ie(U(h,2),R?"changed":h===0?"zero":"");if(tt[b])T.dataset.sourceLine=String(tt[b]);T.title=U(b,6),i.append(T),a+=Mr(h)}let u=document.createElement("span");u.textContent=a,o.append(l,i,u),n.append(o)}Je.replaceChildren(n),kn(),v("memory-state").textContent=Xe,wt.hidden=!Q||Se===Q.memory}function xt(e){gt=e,q.scrollTop=Math.max(0,(Math.floor(e/16)-2)*Dt()),ye.value=U(e,6),pe()}function Or(e){let t=document.createDocumentFragment();for(let s of e.split(`
`)){let n=/^\s+LOC\s+OBJECT CODE|^SYMBOL\s+LENGTH/.test(s)?"heading":/^.{34,44}\d \+/.test(s)?"generated":"";t.append(n?ie(s,n):document.createTextNode(s),`
`)}Lt.replaceChildren(t)}function yt(e){let t=e==="listing";Sn.setAttribute("aria-selected",String(!t)),Cn.setAttribute("aria-selected",String(t)),Sr.hidden=t,Lt.hidden=!t,Ln.hidden=t;try{localStorage.setItem(An,e)}catch{}if(!t)pe()}function Br(e){return{gpr:Array.from(e.gpr),fpr:e.fpr.map((t)=>t.toString(16).toUpperCase().padStart(16,"0")),psw:e.psw(),cc:e.cc}}function Mn(e=!1){if(j=void 0,Ee=0,tt.fill(0),Be.clear(),e)De=void 0,Se=new Uint8Array(se);try{let t=Jt(F.value),s=new mt().load(t.deck),n=s.memory,r=Br(s);Q={assembly:t,memory:n,cpu:r,entry:s.entry};let d=t.module.origin;Be=new Map;for(let{line:o,address:l,length:i}of t.emissions){let a=me+l-d;if(a<0||a+i>se)continue;tt.fill(o,a,a+i);let u=Be.get(o);if(!u)Be.set(o,{address:a,length:i});else{let f=Math.max(u.address+u.length,a+i);u.address=Math.min(u.address,a),u.length=f-u.address}}if(Se=n,Xe="Loaded program",rt(r),Or(t.listing),ze.dataset.kind="ok",ze.textContent=`${t.module.length.toLocaleString()} bytes · ${t.module.name||"(private)"} loaded at ${U(me,6)} · entry ${U(s.entry,6)}`,bn.textContent=`${U(me,6)}–${U(me+Math.max(t.module.length,1)-1,6)}`,!De)xt(s.entry);De=n}catch(t){if(Q=void 0,rt(),j=t instanceof te?t:void 0,De)Se=De;if(Xe=De?"Last successful assembly":"Nothing loaded",ze.dataset.kind="error",ze.textContent=j?`Line ${j.line}, Col ${j.column} · ${j.detail}`:t.message,bn.textContent="",e)Lt.textContent="",xt(me)}Rn.hidden=!j,Et.disabled=!Q||Boolean(ne),Nr(),pe(),Tt()}function Ir(e,t=[]){if(Ue.replaceChildren(e),t.length)Ue.append(ie(t.join(`
`)+`
`,"diagnostic"))}function On(){if(!Q||ne)return;Ue.textContent="";let e=new Worker(new URL("./worker.js",import.meta.url),{type:"module"});ne=e,Te("Running…"),e.onmessage=({data:t})=>{if(ne!==e)return;Pe(),Ir(t.output,t.diagnostics),Se=t.memory,rt(t),Xe=t.failed?"Memory at the end of the run":"After run",Te(`${t.outcome} · ${t.steps.toLocaleString()} instructions`,t.failed),pe()},e.onerror=(t)=>{if(t.preventDefault(),ne!==e)return;Pe(),Te(t.message||"Unable to start the simulator",!0)},Tn=window.setTimeout(()=>{if(ne!==e)return;Pe(),Te("Execution timed out",!0)},5000),e.postMessage({deck:Q.assembly.deck,input:Qe.value})}v("add-tab").addEventListener("click",()=>At());Dn(document.documentElement.dataset.theme==="dark");Ke.addEventListener("click",()=>{let e=document.documentElement.dataset.theme!=="dark";Dn(e);try{localStorage.setItem(Dr,e?"dark":"light")}catch{}});qe.addEventListener("change",()=>{if(qe.value)At(En[qe.value]);qe.value=""});oe.addEventListener("input",()=>{Re().name=yn(oe.value,W.active),v("tab-"+W.active).textContent=Re().name,v("close-"+W.active).setAttribute("aria-label",`Close ${Re().name}`),He()});oe.addEventListener("blur",()=>{oe.value=Re().name});oe.addEventListener("keydown",(e)=>{if(e.key==="Enter")oe.blur()});Qe.addEventListener("input",()=>{Re().input=Qe.value,He()});F.addEventListener("input",()=>{Pe(),Re().source=F.value,He(),Mn(),Te(Ue.textContent?"Output from last run":"Ready")});Ct.addEventListener("pointermove",(e)=>{if(e.pointerType==="touch")return;nt=e.clientY,Nn()});Ct.addEventListener("pointerleave",()=>{nt=void 0,Ge(0,"source")});F.addEventListener("scroll",()=>{st(),Nn()});for(let e of["keyup","click","select","focus"])F.addEventListener(e,Tt);F.addEventListener("keydown",(e)=>{if(e.key!=="Tab"||e.shiftKey)return;e.preventDefault();let t=F.selectionStart,s=t-F.value.lastIndexOf(`
`,t-1),n=[10,16,36,72].find((r)=>r>s)??s+1;document.execCommand("insertText",!1," ".repeat(n-s))});document.addEventListener("keydown",(e)=>{if(!Fe.open&&(e.metaKey||e.ctrlKey)&&e.key==="Enter")e.preventDefault(),On()});Rn.addEventListener("click",()=>{if(!j)return;let e=F.value.split(`
`),s=e.slice(0,j.line-1).reduce((n,r)=>n+r.length+1,0)+Math.min(j.column-1,e[j.line-1]?.length??0);F.focus(),F.setSelectionRange(s,s),F.scrollTop=Math.max(0,(j.line-3)*parseFloat(getComputedStyle(F).lineHeight)),st(),Tt()});Ln.addEventListener("submit",(e)=>{e.preventDefault();let t=ye.value.trim().replace(/^(0x|x')/i,"").replace(/'$/,"");if(!/^[0-9a-f]{1,6}$/i.test(t)||parseInt(t,16)>=se){ye.setCustomValidity("Enter an address from 000000 to 00FFFF."),ye.reportValidity();return}xt(parseInt(t,16))});ye.addEventListener("input",()=>ye.setCustomValidity(""));et.checked=!1;et.addEventListener("change",()=>{if(!et.checked)Ge(0,"hex")});wt.addEventListener("click",()=>{if(!Q||ne)return;Se=Q.memory,rt(Q.cpu),Xe="Loaded program",pe(),q.focus({preventScroll:!0})});q.addEventListener("pointermove",(e)=>{if(e.pointerType==="touch")return;Ie={x:e.clientX,y:e.clientY},vn()});q.addEventListener("pointerleave",()=>{Ie=void 0,Ge(0,"hex")});q.addEventListener("scroll",()=>{pe(),vn()});Sn.addEventListener("click",()=>yt("memory"));Cn.addEventListener("click",()=>yt("listing"));new ResizeObserver(pe).observe(q);Et.addEventListener("click",On);var Bn=null;try{Bn=localStorage.getItem(An)}catch{}Ve(Re());yt(Bn==="listing"?"listing":"memory");
