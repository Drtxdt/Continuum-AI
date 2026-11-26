// Domain terms boost retrieval; they do not replace the corpus or local tools.
export const INTENT_HINTS={
 model_parameters:/参数量|多少参数|上下文.{0,4}(?:多大|长度)|模型架构|权重|parameter count|how many parameters/i,
 capabilities:/能.{0,3}做什么|哪些(?:事情|功能)|什么(?:功能|忙)|what can you do|what.*help.*with/i,
 subscription:/套餐|订阅|(?:plus|pro).{0,20}(?:多少|价格|钱)|pricing plans|subscription/i,
 privacy:/隐私|上传.{0,5}聊天|发送到哪|其他网页|其他标签|data stored|other tabs/i,
 simulation:/模拟|互动作品|真正的大模型|写死|预设回答|simulation|real language model/i,
 gratitude:/谢谢|感谢|多谢|thank you|helped a lot/i,goodbye:/再见|拜拜|先聊到|先走了|goodbye|see you later/i,
 apology:/抱歉|对不起|不好意思|sorry|my mistake/i,insult:/笨蛋|太笨|垃圾|傻|胡说|stupid|useless/i,
 greeting:/^(?:你好|嗨|哈喽|早上好|晚上好|hello|hey\b|hi\b)/i,boredom:/无聊|消磨|打发.{0,5}时间|bored|entertain/i,
 joke:/笑话|joke/i,wellbeing:/你.{0,6}过得怎么样|how are you/i,
 llm_basics:/大语言模型|语言模型.{0,8}(?:为什么|原理)|large language model/i,
 ai_basics:/人工智能|artificial intelligence/i,training_inference:/训练.{0,15}推理|training.*inference/i,
 context_window:/上下文窗口|context window/i,token:/\btoken\b|词元/i,overfitting:/过拟合|overfitting/i,
 neural_network:/神经网络|neural network/i,supervised_learning:/监督学习|supervised learning/i,
 probability:/概率|probability/i,bayes:/贝叶斯|bayes/i,gradient_descent:/梯度下降|gradient descent/i,
 recursion:/递归|recursion/i,algorithm_complexity:/算法复杂度|O\(n\)|big.?o/i,
 internet_http:/\bhttps?\b|请求和响应/i,database_index:/数据库.{0,6}索引|database index/i,
 version_control:/\bgit\b|版本控制|version control/i,climate_weather:/气候|全球变暖|climate/i,
 photosynthesis:/光合作用|photosynthesis/i,gravity:/引力|重力|地球.{0,8}吸引|gravity/i,entropy:/熵|entropy/i,
 resume:/简历|实习经历|résumé|resume/i,essay_outline:/提纲|大纲|outline/i,
 story:/故事|story/i,poem:/诗|poem/i,copywriting:/文案|copywriting/i,
 summary:/总结|会议记录|提炼重点|summari[sz]e/i,rewrite:/生硬|自然一些|润色|rewrite/i,
 study_plan:/学习计划|英语学习|学习安排|study plan/i,time_management:/时间管理|拖延|time management/i,
 brainstorm:/点子|头脑风暴|brainstorm/i
};
export function hintFor(text){const hits=Object.entries(INTENT_HINTS).filter(([,re])=>re.test(text));return hits.sort((a,b)=>(text.match(b[1])?.[0].length||0)-(text.match(a[1])?.[0].length||0))[0]?.[0];}
