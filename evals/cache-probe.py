# Do two different fixed prompts stay cached when they alternate? Standard library only.
import json,urllib.request,time
A="You read messages. "+" ".join(f"Example {i}: message about item {i} becomes line {i%9}." for i in range(70))
B="You write answers. "+" ".join(f"Case {i}: use passage {i} and cite it as {i%5}." for i in range(50))
def go(n,p,k):
    b={"model":"qwen3:4b","stream":False,"raw":True,"keep_alive":-1,"options":{"temperature":0,"num_predict":k,"num_ctx":4096},"prompt":p}
    t=time.time();r=json.load(urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:11434/api/generate",json.dumps(b).encode(),{"Content-Type":"application/json"}),timeout=100))
    print(n,f"wall {time.time()-t:.1f}s prompt {r.get('prompt_eval_count')} in {r.get('prompt_eval_duration',0)/1e9:.2f}s gen {r['eval_count']} in {r['eval_duration']/1e9:.2f}s",flush=True)
go("A1",A+"\nMessage: coal\nLine:",17);go("B1",B+"\nQuestion: why coal\nAnswer:",17)
go("A2",A+"\nMessage: solar in spain\nLine:",17);go("B2",B+"\nQuestion: what is an NDC\nAnswer:",17);go("A3",A+"\nMessage: gdp\nLine:",17)
