(function(root,factory){
 var api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ResumeReadiness=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 var MIN_EXPERIENCE_CHARACTERS=12,MAX_RESUME_CHARACTERS=16000;
 function normalize(value){return typeof value==='string'?value.replace(/\r\n?/g,'\n').trim():'';}
 function meaningful(value){return (value.match(/[A-Za-z0-9\u3400-\u9fff]/g)||[]).length;}
 function supplied(value){return typeof value==='string'&&value.trim().length>=2&&!/^(?:无|暂无|未知|未填|未填写|暂不填写|不提供|稍后提供|待补充|待填写|未识别|目标岗位|求职方向|[-—_\s]+)$/.test(value.trim());}
 function labelled(text,names){var match=new RegExp('(?:^|[\n；;，,|｜])\\s*(?:'+names+')\\s*[:：]\\s*([^\n；;，,|｜]+)').exec(text);return !!match&&supplied(match[1]);}
 function fields(text,options){
  var direction=labelled(text,'求职意向|求职方向|目标岗位|应聘岗位')||supplied(options.role);
  var education=labelled(text,'学校|毕业院校|就读院校|院校')||/(?:^|\n)\s*[\u3400-\u9fffA-Za-z·]{2,24}(?:大学|学院|中学|高中|职业学校|技工学校)(?=[\s|｜·，,]|$)/m.test(text);
  var contact=text.split(/[\n；;，,|｜]/).some(function(part){var value=part.trim(),wechat=/^微信(?:号)?\s*[:：]\s*[A-Za-z][A-Za-z0-9_-]{5,19}$/.test(value);value=value.replace(/^(?:联系方式|联系电话|电话|手机|邮箱|电子邮箱)\s*[:：]\s*/,'');return wechat||/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(value)||/^(?:\+?86[- ]?)?1[3-9]\d{9}$/.test(value)||/^0\d{2,3}[- ]?\d{7,8}$/.test(value);});
  return [{id:'name',label:'姓名',status:labelled(text,'姓名')?'identified':'unrecognized'},{id:'contact',label:'联系方式',status:contact?'identified':'unrecognized'},{id:'education',label:'教育经历',status:education?'identified':'unrecognized'},{id:'direction',label:'求职方向',status:direction?'identified':'unrecognized'}];
 }
 function isCharacterInventory(text){
  if(text.length<64)return false;
  var previous=-1,count=0,ascending=true,descending=true;
  for(var character of text){
   if(/\s/u.test(character))continue;
   var code=character.codePointAt(0);
   if(count){
    if(code<=previous)ascending=false;
    if(code>=previous)descending=false;
    if(!ascending&&!descending)return false;
   }
   previous=code;
   count++;
  }
  return count>=64;
 }
 function hasExperience(text){
  // A sorted character inventory can accidentally contain common action
  // words while carrying no prose or experience.
  if(isCharacterInventory(text))return false;
  // This is an input sufficiency hint, not proof of a claim or a quality score.
  // Identity/skills and a JD cannot supply experience. Ambiguous material asks
  // for an actual action rather than guessing a role, name or achievement.
  var metadata=/^(?:姓名|性别|年龄|出生(?:日期|年月)?|生日|籍贯|民族|政治面貌|住址|地址|现居(?:地)?|电话|手机|邮箱|电子邮箱|联系(?:方式|电话)?|微信(?:号)?|学校|毕业院校|就读院校|院校|学历|学位|专业|求职意向|求职方向|目标岗位|应聘岗位|技能|个人技能)\s*[:：]/;
  var action=/负责|参与|协助|整理|核对|汇总|撰写|编写|开发|搭建|制作|维护|组织|策划|执行|分析|调研|访谈|跟进|测试|处理|收集|归档|检索|翻译|校对|排版|审校|交付|提交|接待|接听|清洗|标注|优化|修复|发布|上线|调试|录入|统计|使用|完成|实现|建立|构建|设计|解决|运营|管理|销售|回答|答复|回复|沟通|协调|对接|跟踪|发放|发送|打印|搬运|讲解|接收|审核|检查|验证|筛选|做过|做了|写了|做成|做完|帮忙|干过|登记|填写|填入|写入|抄录|摘录|记下|记录|清点|盘点|回收|收取|分类|分拣|分装|摆放|贴标|标记|保存|保留|留存|存入|留在|移入|移到|放入|转交|交给|交接|移交|递交|寄送|送给|送到|发给|发到|出示|签收|封存|装订|排序|编号|拍摄|录制|录屏|核验|复核|复查|抽查|巡查|抽检|复测|巡检|排查|分发|撤下|换成|改成|装箱|封装|\b(?:built|developed|created|maintained|organized|analysed|analyzed|tested|supported|prepared|wrote|delivered|recorded|collected|registered|filed|checked|counted|sorted|forwarded|sent|stored|labelled|labeled|photographed|inspected)\b/gi;
  var titleAction=/^(?:策划|分析|调研|测试|优化|统计|设计|运营|管理|销售)$/;
  var routine=/比对|清理|复验|审阅|浏览|测量|校准|拆分|合并|拆成|拆开|分成|撤回|换回|调到|换到|放回|退回|送回|收下|转给|分给|传给|交到|还给|报给|告知|通知|联系|拿去|取回|送至|写到|录到|填到|抄到|搬到|放在|分到|贴到|贴上|收进|码放|分队|加上|加注|删除|去掉|标为|标成|留作|注明|备注|补上|补齐|录音|拍照|扫描|复印|剪辑|截取|截图|上传|下发|下载|回传|导入|导出|开具|签字|量取|粘贴|拧紧|换装|出票|入库|出库|搬到|编成|装成|订成|压成|装好|填写|\b(?:updated|reviewed|measured|edited|entered|placed|moved|copied|printed|scanned|emailed|translated|assembled|handed|dispatched|separated|archived|flagged)\b/gi;
  var spoken=/^(?:(?:我|本人|曾经|曾|当班时|轮到我时|已经|接着|随后|后来|当时|同时|先|再|就|才|又|也|还|都|分别|逐个|逐项|逐件|逐页|单独|现场|手工|会先)\s*){0,5}(?:[改换拆贴写标分放拍留测数搬送验抄补加减查传装取退交记剪排抬填]了|[改换贴写标分放拍留测搬送验抄补交填]过|[改换拆贴写标分放拍留搬送抄传装取退交记剪排填](?:上|下|到|进|给|在|为|成|完|好|回))([\s\S]+)$/;
  var workToken=/(?:登记|分类|回收|清点|盘点|签收|封存|装订|排序|编号|拍摄|录制|核验|复核|抽查|巡查|抽检|复测|巡检|排查|装箱|封装|比对|清理|复验|审阅|浏览|测量|校准|拆分|合并|录音|拍照|扫描|复印|剪辑|截取|截图|上传|下载|导入|导出|签字|粘贴|出票|入库|出库)$/;
  var lead=/^(?:我|本人|日常|每天|每日|每周|每月|定期|曾|曾经|先|随后|后续|主要|独立|共同|参与|协助)?$/;
  var labelOnly=/(?:实习生|工程师|管理员|专员|助理|岗位|专业|方向|技能|课程|培训|能力|职责|经验|政策|制度|流程|方案|案例)$/;
  var future=/(?:计划|打算|准备(?:去|要)?|将(?:要|会|于)|希望|拟(?:于|在)?|预计|即将|待|须|需要|应当|可以|擅长|熟悉|掌握|能够)(?:先|再|去|继续|亲自|负责|协助|参与|独立|学习|如何|\s){0,16}$|\b(?:will|plan(?:ned)? to|intend(?:ed)? to|able to|skilled in)\s*$/i;
  var plannedLead=/^(?:(?:我|本人|未来|下周|下月|之后|目前)\s*){0,3}(?:计划|打算|希望|准备(?:去|要)|即将|预计|将(?:来|要|会)|会|熟练|擅长|熟悉|掌握|能够|了解|想(?:要|以后|将来|下一步|去)|(?:工作计划|学习目标|岗位要求|任职要求|任职资格|岗位描述|岗位介绍|职位描述|招聘要求)\s*[:：]|skills?\s*[:：]|\b(?:will|plan(?:ned)? to|intend(?:ed)? to|able to|skilled in)\b)/i;
  var heading=/^(?:工作经历|实习经历|项目经历|相关经历|社会实践|校园经历|工作内容|工作职责|职责)\s*[:：]\s*/;
  var experienceSection=/^(?:工作经历|实习经历|项目经历|相关经历|社会实践|校园经历|工作内容|work experience|professional experience|projects)(?:\s*[:：]|\s*$)/i;
  var nonExperienceSection=/^(?:工作计划|学习目标|岗位要求|任职要求|任职资格|岗位描述|岗位介绍|职位描述|招聘要求|专业技能|技能|个人技能|skills?)(?:\s*[:：]|\s*$)/i;
  var participant=/(?:本人|我)(?!本人|的|方|国)/;
  var negativeLead=/^(?:(?:我|本人|过往|此前|之前|目前|实际|从来|一直|也|并|都|均|从|仍|还|且)\s*){0,6}(?:没有|没|未|不曾|不能|不(?!仅|但|同|一致)|从未|尚未|待|须|需要|应当|必须|(?:will|never|not)\b)/i;
  var otherPerson='(?:同事|其他人|别人|对方|外包方|负责人|主管|组长|客人|客户|他们|她们)';
  var othersOnly=new RegExp('^(?:(?:当天|次日|随后|当时|之前|之后|每次|每周)\\s*){0,2}'+otherPerson+'|(?:由|归)(?:所有|其他)?'+otherPerson);
  var deniedActor=/(?:并非|不是|不曾)由(?:我|本人)(?:实际|直接|独立|单独|亲自)?/;
  var hypotheticalLead=/^(?:假如|假设|如果|若(?:遇到|发现|有|要)|.{2,24}(?:出现|发生)时)/;
  var retrospective=/(?:那(?:时|天|次|一回)|当(?:时|日|晚)|曾经|以前|后来|次日|随后|[\u3400-\u9fff][了](?!解)|[^通经不][过](?!程|滤))|(?:^|\s)(?:I|we)\s+(?:previously|then|later)\b/i;
  function namesParticipant(value){
   return participant.test(value.replace(/(?:给|向|对|问|请|让|找|等)(?:本人|我)/g,''));
  }
  var evidenceAction=new RegExp(action.source+'|'+routine.source,'gi');
  var groups=[],outsideExperience=false;
  var found=text.split('\n').some(function(line){
   line=line.trim().replace(/^[•●▪]\s*/, '');
   if(nonExperienceSection.test(line)){outsideExperience=true;return false;}
   if(experienceSection.test(line))outsideExperience=false;
   if(outsideExperience)return false;
   return line.split(/[。！？!?；;]/).some(scanSentence);
  });
  return found||detailedWork(groups);
  function scanSentence(sentence){
   if(metadata.test(sentence.trim()))return false;
   return sentence.split(/但是|不过|然而|而是|但|\bbut\b/i).some(function(part){
    var group=part.trim().replace(heading,'');
    if(plannedLead.test(group)||hypotheticalLead.test(group)&&!namesParticipant(group)&&!retrospective.test(group))return false;
    groups.push(group);
    return group.split(/[，,]/).some(containsAction);
   });
  }
  function containsAction(part){
   var clause=part.trim();
   if(metadata.test(clause))return false;
   clause=clause.replace(heading,'');
   if(!possibleWorkClause(clause))return false;
   var speech=spoken.exec(clause);
   if(speech&&meaningful(clause)>=6&&meaningful(speech[1])>=2)return true;
   if(meaningful(clause)<8)return false;
   evidenceAction.lastIndex=0;
   var match,negated=false,prospective=false;
   while((match=evidenceAction.exec(clause))){
    var prefix=clause.slice(0,match.index),tail=clause.slice(match.index+match[0].length),denied=/(?:未|没有|从未|不曾|尚未|没|并非|不)(?:实际|直接|独立|单独|亲自|再)?$|\b(?:never|did not|didn't|have not|haven't|not)\s*$/i.test(prefix);
    if(denied){
     // A negated action scopes over its following coordinated actions until
     // an explicit contrast. Adjectival objects such as 未处理的事项 do not.
     if(!/^的/.test(tail)&&!/(?:将|把|对|针对)(?:尚|仍|暂|还)?(?:未|没有|没)(?:实际|直接|独立)?$/.test(prefix))negated=true;
     continue;
    }
    if(future.test(prefix)){
     if(!/^的/.test(tail)&&!/(?:为|属|标为|记为|列为|尚|仍|暂|还)待$/.test(prefix))prospective=true;
     continue;
    }
    if(negated||prospective)continue;
    if(othersOnly.test(prefix)&&!namesParticipant(prefix)||/的\s*$/.test(prefix)||/^\s*的/.test(tail))continue;
    // Standalone job titles and keyword lists are not an account of work.
    if(titleAction.test(match[0])&&!lead.test(prefix))continue;
    if(workToken.test(match[0])&&labelOnly.test(clause)&&!/[\d]|(?:我|本人|已|曾|按|依据|根据)|了|过/.test(clause))continue;
    if(match[0]==='完成'&&/^(?:本科|硕士|博士|学业|教育|学位|课程学习)/.test(tail))continue;
    if(meaningful(tail)>=2)return true;
   }
   return false;
  }
  function possibleWorkClause(clause){
   return !metadata.test(clause)&&!plannedLead.test(clause)&&!negativeLead.test(clause)&&!deniedActor.test(clause)&&(!othersOnly.test(clause)||namesParticipant(clause));
  }
  function detailedWork(groups){
   // Longer descriptions can substantiate work through a concrete workflow
   // and observable context even when they use unfamiliar action wording.
   // These cues affect intake only. The editor still checks every claim.
   var method=/(?:把|将(?!来|会|要|于)|按(?:照)?|依据|根据|照着|顺着|对照|用(?:了)?|通过|拿着|拿到)[\u3400-\u9fffA-Za-z0-9 ]{4,}|(?:如果|遇到|碰到|等到|收到|看到|当).{3,22}(?:时|才|就|后)|\b(?:using|according to|based on|following|by)\s+[A-Za-z0-9]/i;
   var process=/^(?:先|再|接着|随后|然后|分别|逐(?:行|页|份|条|项|个))(?=[\u3400-\u9fffA-Za-z0-9 ]{3,})|(?:对应|分别|只在|只把|只给|那一项|逐(?:行|页|份|条|项|个))(?=[\u3400-\u9fffA-Za-z0-9 ]{3,})/;
   var context=/(?:当天|当晚|当日|次日|当月|当班|当时|随后|以后|之前|之后|班前|班后|结束后|每(?:次|天|周|月|日|班|场))|[0-9一二两三四五六七八九十百]{1,8}\s*(?:年|月|日|周|份|条|张|次|件|页|组|册|列|行|个|处|段|摞|箱|批|位|笔|项)|^(?:本人|我)(?:曾|在|会|只|先|当时|把|将|用|给|按|对|就|且|也|向|那)|\b(?:each|every|after|before|during)\s+[A-Za-z0-9]/i;
   var materialCount=/[0-9一二两三四五六七八九十百]{1,8}\s*(?:份|条|张|件|页|组|册|列|行|处|段|摞|箱|批|笔|项)[\u3400-\u9fffA-Za-z]{2,}/;
   var processDetail=/出现|直到|另行|另有|单独|分开|各自|后续|最后|仅有|其中|剩下|其余|另一(?:批|份|边|组|栏|列)|同一(?:批|份|组|栏|列)|对不上|不一致|不一样|有差异|有遗漏|有缺页|有缺项|位置|编号|优先|先后|完成后|交班|保留|原样|中间|同时|一并|各有|遇到|碰到|接到|收到|(?:后|前)(?:才|又|再|只)/;
   // A short participant clause can establish who acted. Require corroboration
   // in the surrounding workflow rather than treating pronouns or length as work.
   var sequence=/(?:^|[，,\s])(?:先|再|然后|接着|随后|分开|最后)|(?:时|前|后)(?:我|我们|本人|才|又|再|就|只|没有)|(?:之后|以前|期间|遇到|有时|接到|移开|都|仍)/;
   var resultComplement=/[\u3400-\u9fff](?:开(?!始)|掉|住|好|下|上|进|出|回|完|到|给)[\u3400-\u9fff]{2,}/;
   var witness=/(?:交班|开工|下班|下课|下场|期间|当天|当时|过后|后来|以前|之后|(?:班|场|课|次)[前后]|[^交移递送]后|等.{2,16}(?:时|后)|(?:在|到)[\u3400-\u9fff]{2,6}(?:时|后|前))/;
   var clauses=[],hasMethod=false,hasContext=false,countedObjects=0,processDetails=0,actors=0,workflow=0,past=false,ownedEpisode=false;
   var resultSeen=false,witnessSeen=false,corroborated=false;
   groups.forEach(function(group){
    if(negativeLead.test(group))return;
    if(namesParticipant(group)&&!plannedLead.test(group)&&!othersOnly.test(group)&&!deniedActor.test(group))ownedEpisode=true;
    group.split(/[，,｜|\t]/).forEach(function(part){
     var clause=part.trim();
     if(!possibleWorkClause(clause))return;
     var size=meaningful(clause);
     if(size<4)return;
     if(namesParticipant(clause))actors++;
     var hasPast=retrospective.test(clause)&&!/(?:为了|除了|通过|经过)\s*$/.test(clause);
     if(hasPast)past=true;
     if(size<8)return;
     var hasClauseMethod=method.test(clause)||process.test(clause),hasClauseContext=context.test(clause),hasClauseDetail=processDetail.test(clause);
     if(labelOnly.test(clause)&&!hasClauseMethod&&!hasClauseContext&&!hasClauseDetail)return;
     clauses.push(clause);
     if(hasClauseMethod)hasMethod=true;
     if(hasClauseContext)hasContext=true;
     var quantifiedMaterial=materialCount.test(clause);
     if(quantifiedMaterial)countedObjects++;
     if(hasClauseDetail)processDetails++;
     if(hasClauseMethod||hasClauseDetail||hasClauseContext||sequence.test(clause))workflow++;
     var hasResult=resultComplement.test(clause),hasWitness=witness.test(clause)||quantifiedMaterial;
     corroborated=corroborated||hasResult&&witnessSeen||hasWitness&&resultSeen;
     resultSeen=resultSeen||hasResult;
     witnessSeen=witnessSeen||hasWitness;
    });
   });
   var length=meaningful(clauses.join(''));
   if(clauses.length>=2&&length>=48&&(hasMethod&&(hasContext||processDetails>=2)||countedObjects>0&&processDetails>=2))return true;
   // Admissions can use compact, time-anchored work notes even when their
   // verbs are unfamiliar. Exclude intentions and non-participation first.
   if(hasContext&&clauses.length>=3&&length>=28){
    var observation=/^(?:我(?:是|只是|只在看|仅在看)|本人(?:是|仅为)|目前只(?:看到|听到|了解)|(?:当时|当天|当班时|我|本人)?(?:只|仅)?(?:看到|听到|只听说|听说|参观|观摩|旁观|打算|想要|了解))|(?:考虑过|打算|希望|计划|报名课程|去应聘|未实际参加|尚未参加|没有做过|没参与|不曾实习|仅为求职)/;
    var scopeLead=/^(?:(?:那次|那天|当天|当时|当晚|当班(?:时)?|次日|后来|先前|随后|接着|然后|最后|其后|之后|上次|先|再|只|仍是|仍|也是|由此|平时|日常|每(?:次|班|轮|周|日|月|天)|现场|手工|人工|在[^。；，,]{2,16}?时)\s*){0,5}/;
    var firstPerson=/^(?:由)?(?:本人|我)(?!的|方|国|们)/;
    var nameWithTitle='[\\u3400-\\u9fff]{1,3}(?:师傅|老师|主任|经理|主管|组长|工|同学|先生|女士)';
    var otherSubject='(?:他|她)(?!的|方)|'+otherPerson;
    var thirdPerson=new RegExp('^(?:'+otherSubject+'|'+nameWithTitle+'(?=\\s*(?:$|[：:]|在|那|曾|已|把|将|先|再|每|也|仍|负责|执行|做|[\\u3400-\\u9fff]{1,3}(?:了|过|回|开|好|平|紧|直|齐|到|进|在))))');
    var assignedElsewhere=new RegExp('(?:交)?由\\s*(?:'+otherSubject+'|'+nameWithTitle+')');
    var attributedElsewhere=false,eligible=new Set(clauses),evidence=[];
    // Walk the original clauses so even a short, ineligible attribution
    // limits the subject of following clauses until the author speaks again.
    groups.forEach(function(group){
     if(negativeLead.test(group))return;
     group.split(/[，,｜|\t]/).forEach(function(part){
      var clause=part.trim(),subject=clause.replace(scopeLead,''),self=firstPerson.test(subject);
      if(!self&&(thirdPerson.test(subject)||assignedElsewhere.test(subject))){
       attributedElsewhere=true;return;
      }
      if(self&&possibleWorkClause(subject)&&!observation.test(clause)&&!observation.test(subject))attributedElsewhere=false;
      if(!attributedElsewhere&&eligible.has(clause)&&!observation.test(clause))evidence.push(clause);
     });
    });
    if(evidence.length>=3&&evidence.some(function(clause){return context.test(clause);})&&meaningful(evidence.join(''))>=28)return true;
   }
   if(clauses.length<3||length<36)return false;
   if(actors>0&&workflow>=2&&(past||actors>=2))return true;
   return ownedEpisode&&corroborated;
  }
 }
 function assess(resume,options){
  options=options||{};var text=normalize(resume),recognized=fields(text,options),unrecognized=recognized.filter(function(field){return field.status==='unrecognized';}).map(function(field){return field.id;}),length=meaningful(text),experience=hasExperience(text),code='ready';
  if(typeof resume!=='string')code='invalid_type';else if(!text)code='empty';else if(text.length>MAX_RESUME_CHARACTERS)code='too_long';else if(length<MIN_EXPERIENCE_CHARACTERS)code='too_short';else if(!experience)code=recognized.some(function(field){return field.status==='identified';})?'basic_info_only':'experience_needed';
  var canOptimize=code==='ready',needsCheck=unrecognized.length>0,experienceOnly=canOptimize&&unrecognized.indexOf('contact')>=0&&unrecognized.indexOf('education')>=0,hints={invalid_type:'请填写一段实际经历',empty:'先写一段实际做过的事',too_long:'简历请控制在16000字以内',too_short:'再补充一点实际经历：做了什么、怎么做、交给谁',basic_info_only:'基本信息已收到，再写一段实际经历',experience_needed:'请补充实际做过的工作、项目或校园经历'};
  return {canOptimize:canOptimize,code:code,effectiveLength:length,minCharacters:MIN_EXPERIENCE_CHARACTERS,primaryLabel:experienceOnly?'先优化这段经历':'查看修改建议',basicInfoStatus:needsCheck?'needs_confirmation':'recognized',needsBasicInfoCheck:needsCheck,experienceOnly:experienceOnly,fields:recognized,unrecognizedFields:unrecognized,hint:canOptimize?(experienceOnly?'可先优化这段经历，完整简历可再补姓名、联系方式和教育经历':'可以继续优化已有经历'):hints[code]};
 }
 function validateResume(resume){var state=assess(resume);return state.canOptimize?'':state.hint;}
 return {MIN_EXPERIENCE_CHARACTERS:MIN_EXPERIENCE_CHARACTERS,MAX_RESUME_CHARACTERS:MAX_RESUME_CHARACTERS,assess:assess,validateResume:validateResume};
});
