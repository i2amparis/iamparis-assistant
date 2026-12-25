# Speed of the model on this machine: cold prompt, cached prefix, generation. Standard library only.
import json,urllib.request,time,sys,platform
SYS="You read one message to the IAM PARIS climate assistant and return JSON. "+" ".join(f"Rule {i}: a message about topic {i} goes to intent {i%9}, keep the words the person used." for i in range(45))
S={"type":"object","properties":{"intent":{"type":"string","enum":["data","explain","studies","models","page","tool","about","chat"]},"topic":{"type":"string"},"places":{"type":"array","items":{"type":"string"}},"ask":{"type":"string","enum":["trend","value","highest","lowest","compare","when","why","list"]}},"required":["intent","ask","topic","places"]}
def go(name,msg,fmt=None,n=120):
    b={"model":"qwen3:4b","stream":False,"think":False,"keep_alive":-1,"options":{"temperature":0,"num_predict":n,"num_ctx":4096},"messages":[{"role":"system","content":SYS},{"role":"user","content":msg}]}
    if fmt:b["format"]=fmt
    t=time.time();r=json.load(urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:11434/api/chat",json.dumps(b).encode(),{"Content-Type":"application/json"}),timeout=170));w=time.time()-t
    g=lambda k:r.get(k,0)/1e9
    print(f"{name:14} wall {w:5.1f}s prompt {r.get('prompt_eval_count',0)}tok {g('prompt_eval_duration'):.2f}s gen {r['eval_count']}tok {g('eval_duration'):.2f}s = {r['eval_count']/max(g('eval_duration'),1e-9):.0f} tok/s | {r['message']['content'][:150]!r}",flush=True)
go("cold+json","which model gives the highest solar power in europe in 2050?",S)
go("warm+json","what happens to coal in india?",S)
go("warm+json","will greece reach net zero emissions?",S)
go("warm+prose","In three sentences, explain why climate models disagree.",None,90)
