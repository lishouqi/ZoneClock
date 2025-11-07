接入点：ep-20250424170354-52mbn

API-KEY: 7da816bb-4842-49dc-b932-99007dac3ea2





curl https://ark.cn-beijing.volces.com/api/v3/chat/completions \\

&nbsp; -H "Content-Type: application/json" \\

&nbsp; -H "Authorization: Bearer $ARK\_API\_KEY" \\

&nbsp; -d $'{

&nbsp;   "model": "ep-20250424170354-52mbn",

&nbsp;   "messages": \[

&nbsp;       {

&nbsp;           "content": \[

&nbsp;               {

&nbsp;                   "image\_url": {

&nbsp;                       "url": "https://ark-project.tos-cn-beijing.ivolces.com/images/view.jpeg"

&nbsp;                   },

&nbsp;                   "type": "image\_url"

&nbsp;               },

&nbsp;               {

&nbsp;                   "text": "图片主要讲了什么?",

&nbsp;                   "type": "text"

&nbsp;               }

&nbsp;           ],

&nbsp;           "role": "user"

&nbsp;       }

&nbsp;   ]

}'

