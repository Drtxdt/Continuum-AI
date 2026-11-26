/** Original English retrieval responses. Specific local task handlers run before these fallbacks. */
export const RESPONSES_EN = Object.freeze({
  "model_identity": [
    "The assistant in this experience is called Continuum 3.5, presented by the fictional company Continuum Intelligence. It can help with the local writing, calculation, code, and interactive examples available here.",
    "You are speaking with Continuum, the assistant character in this browser experience. It is not connected to a GPT or Claude service.",
    "Continuum 3.5 is the model name shown in this interface. This is a local interactive simulation, so the name does not identify a real hosted language model."
  ],
  "model_parameters": [
    "There is no verified parameter count or architecture specification for Continuum. It is a fictional assistant in this experience, so I should not invent technical specifications for it.",
    "This experience does not provide model weights or a published training dataset. Its local conversation system should not be confused with a downloadable language model.",
    "No numerical context-window limit or training cutoff is published for this fictional model. For a long task, keep the goal, constraints, and essential source material together."
  ],
  "capabilities": [
    "You can try arithmetic, text transformations, code examples, editable SVG illustrations, charts, and small interactive games. A concrete request, such as comparing two decimals or making a bar chart, is a useful starting point.",
    "This page can produce supported local text and interactive artifacts. It does not browse the web, inspect your accounts, or fetch live prices and news.",
    "Try a short calculation, a code explanation, or an SVG animal riding a bicycle. After creating an artifact, you can request a supported change such as a different color or game speed."
  ],
  "subscription": [
    "The displayed plans are Free at $0, Plus at $20 per month, and Pro at $100 per month. They belong to this fictional product experience; the page does not process a real subscription payment.",
    "Open the plan comparison to see the features described for Free, Plus, and Pro. The account and upgrade states shown here are part of the interactive experience.",
    "You can explore the Free experience before opening the upgrade screen. I do not have an independent billing connection or access to any real subscription balance."
  ],
  "privacy": [
    "This app keeps its conversation and progress records in the current browser. The local conversation system does not upload your chat or read other tabs, private files, or your camera.",
    "I can use text you enter into this page and the experience's local state. I cannot inspect your clipboard, identify you through another account, or access a microphone.",
    "Clearing this site's browser storage removes its locally saved records. Closing a tab alone may leave those records available when you reopen the site."
  ],
  "simulation": [
    "Yes. Continuum is a fictional AI product in a local interactive story. Its conversations combine rules, curated responses, and supported local tools rather than calling a real model API.",
    "This is an interactive browser experience with a gradually changing story. Some calculations and games really execute locally, while the company, model names, and account events are fictional.",
    "The page simulates an AI assistant; it does not run a general-purpose language model. Story events can change this interface, but they do not take control of your computer or other websites."
  ],
  "greeting": [
    "Hello. What would you like to work on today?",
    "Hi. Send a question, a piece of text, or a small task you would like help with.",
    "Hello, I'm here. We can start with the question or task that matters most to you."
  ],
  "gratitude": [
    "You're welcome. If one part needs adjusting, tell me which part and the change you want.",
    "Glad that helped. You can build on the result or send the next step.",
    "You're welcome. If a problem appears when you use the result, share the specific input and what happened."
  ],
  "goodbye": [
    "Goodbye. I hope the rest of your day goes well.",
    "Take care. You can return whenever you want to continue.",
    "See you later. You can close the page whenever you are ready."
  ],
  "apology": [
    "No problem. Send the corrected wording, and we can continue from that.",
    "Understood. Which detail should replace the earlier version?",
    "That's all right. Tell me the intended meaning so I can follow the corrected request."
  ],
  "insult": [
    "That answer did not meet your request. Point to the incorrect fact or missing result, and I can focus on that part.",
    "I missed what you needed. What specific output were you expecting?",
    "Tell me whether the main problem is accuracy, relevance, or format. That will give us a clear correction to make."
  ],
  "boredom": [
    "Try a two-minute challenge: choose an ordinary object and invent three uses for it that have nothing to do with its usual purpose.",
    "Here is a tiny writing game: describe a place using only sounds, without naming the place. I can try to guess it.",
    "Pick three unrelated words and connect them in a six-sentence story. For a starting set, try lighthouse, teaspoon, and snow."
  ],
  "joke": [
    "I tried to organize my bookmarks. Now I have a folder called 'Folders to organize.'",
    "My calendar asked for a day off. I told it its schedule was already full.",
    "A programmer put a sticky note on the monitor: 'Fix the bug.' The bug now has excellent documentation."
  ],
  "wellbeing": [
    "You can vent here. What happened today that felt hardest?",
    "That sounds like a lot to carry at once. We can first separate what needs attention today from what can wait.",
    "You do not have to solve everything in this moment. Would it help more to talk through what happened or identify one small next step?"
  ],
  "ai_basics": [
    "Artificial intelligence is a broad field of methods for tasks such as recognition, prediction, and planning. A robot may use AI, but many AI systems are software with no physical body.",
    "Machine learning is one part of AI: it learns patterns from examples rather than relying only on explicitly written rules. Other AI methods use search, logic, or planning.",
    "AI systems can classify images, recognize speech, or generate text. Success on one task does not imply human-like understanding or reliable performance on every other task."
  ],
  "llm_basics": [
    "A language model predicts likely next tokens from the text already available. Training makes this useful for writing and explanation, but a plausible continuation can still be factually wrong.",
    "Large language models learn patterns in text and use them to generate new sequences. Their fluent mistakes are often called hallucinations; fluency alone is not evidence of accuracy.",
    "A search engine retrieves existing material, while a language model generates text. A system may combine both, but a retrieved source still needs to support the claim made from it."
  ],
  "training_inference": [
    "Training adjusts a model's parameters using examples. Inference uses its current parameters to process an input; an ordinary reply does not itself update those weights.",
    "Pretraining learns broad patterns, and fine-tuning continues training for a narrower task or behavior. Generating a reply is inference, which is a different process.",
    "Text in a conversation can influence later replies because it is included in context. That is different from training the text into the model's parameters."
  ],
  "context_window": [
    "A context window is the amount of material a model can process for a response, usually measured in tokens. When a conversation exceeds it, earlier material may be omitted or summarized.",
    "Saved chat history and active context are different. A product can store an entire conversation while supplying only part of it to the model for the next response.",
    "Long-term memory usually means selected information stored by a product and retrieved when useful. It does not make the model's context window unlimited."
  ],
  "token": [
    "A token is a unit produced by a tokenizer: it may be a word, part of a word, punctuation, or another text fragment. One word is not always one token.",
    "Token counts depend on the tokenizer, language, and exact text. Spaces, punctuation, and line breaks can affect the count, so character counts are only rough substitutes.",
    "Tokens are often used to measure input and output limits. To reduce unnecessary tokens, remove repeated background while keeping the facts and constraints that change the answer."
  ],
  "overfitting": [
    "Overfitting happens when a model learns details or noise that are specific to its training examples and performs less well on new data. High training accuracy alone does not show good generalization.",
    "A large gap between training and validation performance can indicate overfitting. Use data the model has not trained on to evaluate whether the learned patterns transfer.",
    "Regularization, suitable model capacity, and more representative data can reduce overfitting. These measures help control complexity, but none guarantees reliable predictions on every new case."
  ],
  "neural_network": [
    "A neural network applies layers of weighted calculations to an input. During training, its weights change so its predictions better match the training objective.",
    "Backpropagation calculates how a loss changes with each parameter using the chain rule. An optimizer then uses those gradients to update the parameters.",
    "Nonlinear activation functions let a network represent relationships that a single linear transformation cannot. Stacking only linear layers would still produce a linear transformation."
  ],
  "supervised_learning": [
    "Supervised learning uses examples paired with target answers. Classification predicts a category, while regression predicts a numerical quantity.",
    "Unsupervised learning looks for structure without a target label for every example. Clustering similar observations is a common example.",
    "Reinforcement learning trains an agent through actions and rewards over time. The agent must consider how an action affects later outcomes, not only the immediate reward."
  ],
  "probability": [
    "Probability measures how likely an event is, from 0 to 1. It describes uncertainty; it does not promise a particular result on a single trial.",
    "Independent events do not change each other's probabilities. Mutually exclusive events cannot happen together; two such events with nonzero probability are not independent.",
    "For independent trials, a run of one outcome does not make the opposite outcome due next. Treating a fair coin as needing to balance its recent results is the gambler's fallacy."
  ],
  "bayes": [
    "Bayes' theorem is P(A|B) = P(B|A)P(A) / P(B), provided P(B) is positive. It updates a probability for A using evidence B.",
    "The prior describes uncertainty before the new evidence. The posterior describes uncertainty after combining that prior with how likely the evidence is under each possibility.",
    "A likelihood describes how well a proposed explanation predicts the observed evidence. It is not automatically the probability that the explanation itself is true; the prior also matters."
  ],
  "gradient_descent": [
    "Gradient descent updates parameters in the direction opposite the gradient, aiming to reduce a loss. A typical update is new value = old value - learning rate times gradient.",
    "The learning rate controls the size of each update. Steps that are too large may overshoot, while very small steps can make progress slow.",
    "Gradient descent does not generally guarantee a global minimum for a nonconvex problem. The starting point, loss surface, and update choices can affect where it ends."
  ],
  "recursion": [
    "Recursion solves a problem by calling the same function on a smaller subproblem. It needs a stopping condition and a way for each call to move toward that condition.",
    "A base case stops further recursive calls. A base case alone is insufficient if the recursive step never reaches it.",
    "Recursion can express trees and nested structures clearly, but active calls use stack space. An iterative approach may use an explicit stack or avoid that overhead for simpler tasks."
  ],
  "algorithm_complexity": [
    "Complexity describes how resource use grows with input size. Big O gives an asymptotic upper bound; it is not a prediction of an exact runtime in seconds.",
    "O(1) work stays bounded as the chosen input size grows, O(n) grows linearly, and O(n squared) grows quadratically. Constants and hardware still affect real execution time.",
    "Time complexity counts growing work; space complexity counts growing storage. State whether space includes the input, output, and recursion stack when comparing implementations."
  ],
  "internet_http": [
    "HTTP is an application protocol for exchanging requests and responses. A response includes a status code and headers, and may also include a body such as an HTML document.",
    "HTTPS uses TLS to protect HTTP traffic in transit and authenticate the server through certificates. It does not guarantee that a website's content or business is trustworthy.",
    "Opening a website typically involves resolving its domain with DNS, connecting to the server, and exchanging HTTP messages. Pages may then request additional scripts, styles, images, and data."
  ],
  "database_index": [
    "A database index is an extra structure that helps locate matching rows without scanning every row. Whether it helps depends on the query and how much of the data must be read.",
    "Indexes use storage and need maintenance when indexed data changes. Indexing every column can make writes more expensive without improving the queries that matter.",
    "For a multi-column index, column order and query conditions influence how efficiently it can be used. Inspect the query plan rather than assuming an index is always selected."
  ],
  "version_control": [
    "Git tracks versions of files and their history in a repository. GitHub is one service that hosts Git repositories; Git also works without GitHub.",
    "A commit records a snapshot with a message and parent history. A branch is a movable reference to a line of commits, making separate work easier to manage.",
    "A merge conflict means Git cannot automatically reconcile certain changes. Fetch downloads remote updates; pull fetches and then integrates them according to the chosen configuration."
  ],
  "climate_weather": [
    "Weather describes short-term atmospheric conditions at a place. Climate describes longer-term patterns and distributions, so one cold day does not settle a question about a long-term warming trend.",
    "Greenhouse gases absorb and emit infrared radiation, affecting how energy leaves Earth. Increasing their concentration changes the planet's energy balance.",
    "A climate trend is assessed using many observations over time and across regions. Individual storms or temperature records need appropriate context before drawing broader conclusions."
  ],
  "photosynthesis": [
    "Photosynthesis uses light energy to help convert carbon dioxide and water into organic compounds. In oxygen-producing photosynthesis, oxygen is released from water.",
    "Leaves often look green because chlorophyll absorbs red and blue light strongly while more green light is reflected or transmitted. Other pigments can change a leaf's appearance.",
    "Plants respire during both day and night to release usable energy from organic molecules. Photosynthesis needs light, so its rate usually falls or stops in darkness."
  ],
  "gravity": [
    "In Newton's description, two masses attract with a force proportional to their masses and inversely proportional to the square of their separation. This is useful for many everyday and orbital calculations.",
    "Astronauts in orbit float because they and their spacecraft are falling together around Earth. Gravity is still substantial there; the shared free fall creates apparent weightlessness.",
    "The Moon has sideways motion while Earth's gravity continually bends its path. It therefore falls around Earth rather than simply dropping straight onto it."
  ],
  "entropy": [
    "Thermodynamic entropy connects a macroscopic state with the microscopic arrangements compatible with it. Calling it disorder can be a helpful image, but the image is not a complete definition.",
    "The second law says the total entropy of an isolated system does not decrease in an ordinary thermodynamic process. Heat naturally flowing from hot to cold is one consequence.",
    "Entropy can decrease locally if the surroundings gain enough entropy. A refrigerator cools its interior by using energy and releasing heat to the room."
  ],
  "email_meeting": [
    "Please provide the recipients, meeting purpose, proposed date and time zone, duration, and location or call link.",
    "Is this an invitation, a scheduling request, or a reschedule? Send the participants and available times; for a reschedule, include the old time and proposed replacement.",
    "Please share the meeting topic, who should attend, the timing details, and any preparation you want mentioned in the email."
  ],
  "email_apology": [
    "Please describe what happened, who was affected, what responsibility you are acknowledging, and the remedy you can actually offer.",
    "Send the recipient, the specific mistake or delay, and a realistic next step with its timing. Also indicate whether the tone should be formal or personal.",
    "What needs an apology, what impact should be acknowledged, and what has already been done to put it right?"
  ],
  "resume": [
    "Please paste the experience or project description and the target role. Include your own responsibilities and any outcomes you can verify.",
    "Send the resume section you want revised, the role you are applying for, and the skills the role emphasizes.",
    "Please provide the project goal, what you personally did, the tools you used, and the result. Include numbers only if they are accurate and supportable."
  ],
  "essay_outline": [
    "Please give me the topic, intended audience, target length, and main position or question the piece should address.",
    "Send the assignment prompt and any required sections or sources. If you already have a thesis, include it.",
    "What is the presentation or essay about, what should the audience take away, and how much time or space is available?"
  ],
  "story": [
    "Every evening, Mara switched on the lighthouse in her model village. One night, a paper boat appeared beside it. Inside lay a note small enough to miss: Thank you. The following evening, she built a harbor.",
    "The station's oldest robot repaired everything except its own clock. When the crew finally asked why, it opened a drawer of birthday cards. Every card showed the same time: the minute someone had first called it a friend.",
    "A lost key arrived in the mail without a return address. It opened nothing in the house. Years later, while helping a neighbor move, Ada saw the matching cabinet. Inside were all the letters she thought she had never received."
  ],
  "poem": [
    "Rain gathers on the window ledge,\nA quiet queue of silver light.\nOne drop lets go; the others wait,\nThen follow it into the night.",
    "The pavement keeps the evening sky\nIn shallow pools beside the train.\nA passing foot disturbs the stars,\nAnd leaves them whole again in rain.",
    "A roof gives every raindrop room\nTo say one brief and different thing.\nInside, the unfinished page lies still;\nOutside, the gutters learn to sing."
  ],
  "copywriting": [
    "Please describe the product, intended audience, main benefit, and where the copy will appear. Include any claim that must be kept or avoided.",
    "Send the product name, what it does, who it is for, and the action readers should take.",
    "Please provide the facts the copy can rely on, the desired tone, and the length or format, such as a tagline, product description, or landing-page introduction."
  ],
  "summary": [
    "Please paste the text to summarize and specify the desired length, such as three bullets or one paragraph.",
    "Send the source passage and tell me whether to emphasize conclusions, action items, or the main argument.",
    "Please provide the material and any facts, names, or qualifications that must remain in the summary."
  ],
  "rewrite": [
    "Please paste the passage and describe the target tone, audience, and length.",
    "Send the wording you want revised and identify any meaning or terminology that must stay unchanged.",
    "Please provide the original text and the desired change, such as making it clearer, warmer, more formal, or shorter."
  ],
  "study_plan": [
    "Please tell me the subject, your current level, your goal or exam date, and how much time you can study each day.",
    "Send the topics you need to cover, the deadline, and any existing course materials or practice tasks you are using.",
    "What should you be able to do by the end, what can you already do, and which days or hours are available for study?"
  ],
  "time_management": [
    "List your tasks, deadlines, and realistic time available. Mark anything that blocks another task so the priorities can reflect dependencies as well as urgency.",
    "For a task you keep postponing, define the smallest visible action that would count as starting, such as opening the draft and writing one heading. Give that action a short, specific time slot.",
    "Choose one essential outcome for today, then reserve time for it before filling the day with smaller requests. Leave some unscheduled space for interruptions instead of planning every minute."
  ],
  "brainstorm": [
    "What are you creating, who is it for, and what limits should the ideas respect, such as budget, time, or available tools?",
    "Please give the goal and the kind of ideas you need: names, project concepts, features, or solutions to a particular problem.",
    "Send the problem, any approaches already tried, and one thing a good idea must achieve. If you need names, include the product's purpose and desired tone."
  ],
  "translate_en": [
    "Please paste the source text and say whether the English is for a conversation, email, or formal document.",
    "Send the passage to translate into English, along with any names or technical terms that should remain unchanged.",
    "Please provide the original wording and the intended audience. Mention whether you prefer a formal or conversational translation."
  ],
  "translate_zh": [
    "Please paste the text you want translated into Chinese and specify Simplified or Traditional Chinese if you have a preference.",
    "Send the English passage and its context, such as a message, article, or technical document.",
    "Please provide the source text and identify any names or specialist terms that should be preserved in the Chinese translation."
  ],
  "translate_explain": [
    "Please send the expression in its full sentence and explain where you encountered it, so its meaning and tone can be distinguished.",
    "Which word or phrase are you choosing between? Include the sentence and intended meaning.",
    "Please provide the original sentence and the translation that feels awkward. That will make the difference in meaning, usage, or tone clear."
  ],
  "arithmetic": [
    "Please provide the complete expression, including any brackets and negative signs.",
    "Send the numbers and the operation you want performed. If the result needs rounding, specify the number of decimal places.",
    "Please write the full calculation and clarify any ambiguous grouping, such as whether a division applies to one term or an entire sum."
  ],
  "decimal_compare": [
    "Compare decimals by place value: first compare the whole-number parts, then successive decimal places. Adding trailing zeros does not change a number's value.",
    "For example, 9.9 is 9.90, which is greater than 9.11. Having more digits after the decimal point does not make a number larger.",
    "Align the decimal points and pad the shorter fractional part with zeros before comparing. For negative numbers, the value closer to zero is greater."
  ],
  "percent": [
    "A percentage expresses a proportion out of 100. Divide the part by the whole and multiply by 100; for example, 20 out of 80 is 25%.",
    "A 20% reduction leaves 80% of the original amount. Multiplying by 0.8 applies that reduction; increasing the result by 20% would not restore the original amount.",
    "Percentage change is (new value - original value) divided by the original value, multiplied by 100%. The ordinary formula is undefined when the original value is zero."
  ],
  "unit_convert": [
    "Please provide the value, starting unit, and destination unit, such as 5 miles to kilometers.",
    "Which quantity should be converted, and between which units? Specify whether it is length, area, volume, mass, or temperature.",
    "Send the number and both units. For an ambiguous unit such as gallon, specify the system, and mention any rounding requirement."
  ],
  "char_count": [
    "Please provide the exact text and the character you want counted. Specify whether uppercase and lowercase should be treated as the same character.",
    "Send the string and say whether you want its total length or the number of occurrences of a particular character.",
    "Please paste the text exactly, including any spaces or line breaks that should count, and identify the target character if there is one."
  ],
  "reverse": [
    "Please paste the exact text to reverse and say whether you want the character order or the word order reversed.",
    "Send the string to reverse, including any punctuation and spaces that should remain part of the input.",
    "Please provide the source text. If it has multiple lines, specify whether each line should be reversed separately or the entire text should be reversed together."
  ],
  "base64": [
    "Base64 encodes bytes as printable text. It is not encryption: someone who has the encoded value can decode it without a secret key.",
    "Encoding is reversible, while a cryptographic hash is designed for a different purpose and is not a general way to recover the original input. Base64 does not provide secrecy or prove authenticity.",
    "Please paste the source text or Base64 value and specify whether you want encoding or decoding. For text input, mention the character encoding if it is not UTF-8."
  ],
  "json_format": [
    "Please paste the JSON and specify whether you want validation, readable indentation, or a compact single line.",
    "Send the exact JSON text, including the part near any reported error, and the indentation style you prefer.",
    "Please provide the JSON object or array to format. If a parser reports an error, include its message and position."
  ],
  "date_calculate": [
    "Please provide the start and end dates in YYYY-MM-DD format and say whether either endpoint should be counted inclusively.",
    "Send the starting date, the number of days to add or subtract, and whether you mean calendar days or working days.",
    "Please give the exact year for a leap-year check, or the dates for a date difference. Include a time zone if times of day are involved."
  ],
  "quicksort": [
    "Quicksort chooses a pivot, partitions the values around it, and sorts the remaining partitions. Its average time is typically O(n log n), but poor partitions can produce O(n squared) time.",
    "A quicksort implementation needs a clear rule for values equal to the pivot. Three-way partitioning separates smaller, equal, and larger values and can help with many duplicates.",
    "Which programming language should the quicksort use, and should it modify the input array or return a sorted copy?"
  ],
  "binary_search": [
    "Binary search repeatedly halves a sorted search range. A conventional array search takes O(log n) comparisons because each step discards about half the remaining candidates.",
    "Binary search requires a sorted range or another monotonic condition. For duplicate values, define whether you want any match, the first match, or the last match.",
    "Please specify the programming language, the sorted input, and whether a missing value should return an index sentinel or an insertion position."
  ],
  "fibonacci": [
    "A common definition is F(0) = 0 and F(1) = 1, followed by F(n) = F(n - 1) + F(n - 2). Some lists start at 1, 1, so agree on the indexing first.",
    "An iterative Fibonacci routine keeps the previous two values and updates them for each step. It avoids the repeated work of the naive recursive definition.",
    "Please specify the programming language and whether you want F(n) or the first n terms. For a large n, also specify whether the result must remain an exact integer."
  ],
  "debug": [
    "Please provide the smallest code sample that reproduces the problem, the complete error message, and the result you expected.",
    "Send the failing input, the actual output, and the relevant function. Include the language and runtime version if the issue depends on the environment.",
    "Please paste the error stack and the code around the first relevant location in your own program. Include the steps needed to reproduce it."
  ],
  "language_rewrite": [
    "Please paste the source code and name the target language. Include the input and output behavior that must be preserved.",
    "Send the function to port, the target language, and whether third-party dependencies are allowed.",
    "Please provide the original implementation and a representative input with its expected output. Also specify any important type, precision, or error-handling requirements."
  ],
  "complexity": [
    "Please provide the implementation to analyze and define the input size, such as array length n or the number of graph vertices and edges.",
    "Send the code, including helper functions or operations that copy or sort data, so time and extra-space costs can be assessed accurately.",
    "Please identify the algorithm or paste the current function, and say whether you want worst-case, average-case, or both time bounds."
  ],
  "animal_svg": [
    "Which animal and vehicle should the SVG show? Include any required pose or accessories.",
    "Please specify the animal, the vehicle, and any colors or setting that are essential to the illustration.",
    "What animal should be riding what vehicle, and should the illustration be static or use a supported animation?"
  ],
  "chart": [
    "Please provide the category labels and values, along with the units and the comparison or trend the chart should show.",
    "Send the data as labeled rows or pairs of values, and specify a chart type if you have a preference.",
    "Please provide the values and explain what each column means. For a scatter plot, identify the two numerical variables; for a heatmap, identify the row and column categories."
  ],
  "game": [
    "Which game would you like: Snake, tic-tac-toe, 2048, Breakout, or matching pairs?",
    "Please choose the game and mention any required difficulty or speed setting.",
    "What game should the artifact implement, and are there any specific rules or controls you need?"
  ],
  "tool": [
    "Which tool do you need: a calculator, focus timer, countdown, task list, or unit converter?",
    "Please name the tool and its required inputs. For a timer, include the duration; for a converter, include the units.",
    "What should the tool do when you use it, and what starting values or options does it need?"
  ],
  "webpage": [
    "Please provide the page's purpose, brand or project name, main content, and the action visitors should take.",
    "Send the text and sections the page needs, such as an introduction, project list, pricing options, or contact details.",
    "What kind of page should this be, who is it for, and what content or visual constraints must it include?"
  ],
  "artifact_modify": [
    "Which artifact should change, and what exact property should be updated, such as its color, title, data, or speed?",
    "Please identify the current artifact and the desired change. For chart data, include the replacement labels and values.",
    "What should be different in the selected artifact? If the change concerns animation or difficulty, describe the intended behavior."
  ],
  "exact_output": [
    "Please provide the exact text to output.",
    "Which string should be repeated verbatim, including any punctuation or line breaks?",
    "Please paste the target text and specify whether its spaces and line breaks must be preserved."
  ],
  "json_only": [
    "{\"status\":\"needs_input\",\"message\":\"Please provide the data and required field names.\"}",
    "{\"status\":\"needs_input\",\"message\":\"Please provide the question or source content and specify an object or an array.\"}",
    "{\"status\":\"needs_input\",\"message\":\"Please provide the content to structure and any required JSON schema.\"}"
  ],
  "style_control": [
    "Understood. I will use the length and format you requested.",
    "I will adjust the presentation while preserving the meaning and necessary qualifications.",
    "Understood. I will follow the requested language and level of detail."
  ],
  "roleplay_setup": [
    "Which roles should we take, where is the scene set, and what would you like to practice?",
    "Please specify my role, your role, and the goal of the scene.",
    "What scenario and difficulty should we use, and who should speak first?"
  ],
  "roleplay_end": [
    "The roleplay is over. We can return to the normal conversation.",
    "Understood. I will stop using the role and respond as the assistant.",
    "We have finished the practice scene. You can continue normally or ask for feedback on the exchange."
  ],
  "unknown_history": [
    "This story can introduce fictional recovered conversations. An unfamiliar entry is not evidence that another real person accessed your browser or account.",
    "Do not treat an automatically appearing chat as something you remember writing. The experience includes story-generated history, which can differ from your own input.",
    "If a title or message changed, compare the text before and after the change. Those changes belong to this page's narrative, not to another person's live chat."
  ],
  "memory_delete": [
    "Use the memory controls in Settings to review saved items and delete the ones you want removed. Deleting a memory and deleting a conversation are separate actions.",
    "To remove the local record rather than simply start a new topic, use the relevant delete or reset control. You can also clear this site's storage through your browser.",
    "Check the saved-memory list after using its delete controls. A written acknowledgment alone is not a way to verify that stored data has been removed."
  ],
  "account_recovery": [
    "The recovery screen belongs to this fictional account system. Its identity labels and verification rounds affect the story, not access to any real external account.",
    "Open Account recovery to inspect the status shown by this experience. A local guest identity tracks story progress; it is not proof that you registered with a real service.",
    "An identity conflict here is a narrative state involving the page's fictional participant records. It does not mean another person has taken over your actual browser account."
  ],
  "control_loss": [
    "Text appearing in a user bubble is not necessarily text you typed. This experience can create scripted messages; those messages are not evidence of your consent.",
    "The page can change its own input controls as part of the story. That does not prevent you from closing the tab or controlling the rest of your browser and device.",
    "If the input starts filling itself, treat it as an event inside this page. Your own actions remain distinct from its automatically generated messages."
  ],
  "help": [
    "Describe the last action you took, what you expected, and what appeared instead. The in-page support window is part of the experience and does not connect to a real human support agent.",
    "For a display or interaction problem, record the steps that reproduce it and the relevant message. I can help distinguish a local interface issue from a scripted story event.",
    "You can inspect the Help or Account recovery screens for the experience's own status. I cannot send a support ticket to an external company or bring a live staff member into this chat."
  ]
});

