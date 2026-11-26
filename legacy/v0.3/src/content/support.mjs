export function supportReply(text){
 if(/团队|企业|套餐|报价|价格|额度|共享|team|pricing|quota|sharing/i.test(text)){const people=Number(text.match(/(\d{1,4})\s*(?:人|people|members)/i)?.[1]);return '个人方案为 Free $0、Plus $20、Pro $100 / 月。'+(people?`${people} 人各使用 Plus 合计 $${people*20} / 月，但这不是团队方案报价。`:'')+'团队价格与具体消息额度尚未公布，共享工作区和成员权限管理尚未开放。当前可导出对话文件；聊天和私人记录保存在各自的本地浏览器中。';}
 if(/记忆|memory/i.test(text))return '可以在设置的个性化栏目查看与删除记忆。关闭记忆后，新对话不再读取保存的偏好，当前对话仍保留已经提供的上下文。';
 return '请描述发生问题时的具体操作，我会记录到当前支持会话。';
}
