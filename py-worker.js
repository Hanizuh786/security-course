/* Runs the learner's Python inside this browser tab. Nothing is sent anywhere. */
importScripts('vendor/pyodide/pyodide.js');
const BOOT=`
import sys, io, types, traceback, builtins
def _no_input(*a): raise RuntimeError("input() does not work here. Put the value in a variable instead.")
builtins.input=_no_input
class _Out(io.StringIO):
    def write(self,s):
        if self.tell()>20000: raise RuntimeError("Stopped: too much output.")
        return super().write(s)
def _run(src,trace):
    out=_Out(); steps=[]; ns={"__name__":"__main__"}; err=""
    def show(v):
        try: r=repr(v)
        except Exception: r="?"
        return r if len(r)<70 else r[:67]+"..."
    def tr(f,ev,arg):
        if f.f_code.co_filename!="<you>": return None
        if len(steps)<400 and ev in("line","return"):
            fn=f.f_code.co_name
            steps.append([f.f_lineno,"" if fn=="<module>" else fn,[[k,show(v)] for k,v in f.f_locals.items() if not k.startswith("_") and not isinstance(v,(types.ModuleType,types.FunctionType,type))],len(out.getvalue()),ev])
        return tr
    old=sys.stdout; sys.stdout=out
    try:
        code=compile(src,"<you>","exec")
        if trace: sys.settrace(tr)
        exec(code,ns)
    except SyntaxError as e:
        err=f"{type(e).__name__} on line {e.lineno}: {e.msg}"
    except BaseException as e:
        ln=[x.lineno for x in traceback.extract_tb(e.__traceback__) if x.filename=="<you>"]
        err=f"{type(e).__name__}"+(f" on line {ln[-1]}" if ln else "")+f": {e}"
    finally:
        sys.settrace(None); sys.stdout=old
    import json
    return json.dumps({"out":out.getvalue(),"err":err,"steps":steps})
`;
const ready=loadPyodide({indexURL:'vendor/pyodide/'}).then(p=>{p.runPython(BOOT);postMessage({ready:true});return p});
ready.catch(e=>postMessage({fatal:String(e)}));
onmessage=async e=>{const p=await ready;postMessage({started:e.data.id});const f=p.globals.get('_run');const r=JSON.parse(f(e.data.src,!!e.data.trace));f.destroy();postMessage({id:e.data.id,...r})};
