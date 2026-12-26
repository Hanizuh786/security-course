/* Runs the learner's Python inside this browser tab. Nothing is sent anywhere. */
importScripts('vendor/pyodide/pyodide.js');
const BOOT=String.raw`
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

_NULL=type("NULL",(),{"__repr__":lambda s:"NULL"})()
def _xray(src,line):
    """What Python itself makes of one line: tokens, tree, bytecode, and the values on its stack."""
    import ast, dis, json, tokenize, operator, textwrap
    ns={"__name__":"__main__"}; quiet=_Out(); old=sys.stdout; sys.stdout=quiet
    if src:
        try: exec(compile(src,"<you>","exec"),ns)
        except BaseException: pass
        finally: sys.stdout=old
    sys.stdout=old
    code=textwrap.dedent(line).strip(); shown=code
    if code.endswith(":"): code+=" pass"
    res={"line":shown,"tokens":[],"tree":[],"ops":[],"err":"","out":"","note":""}
    try:
        for t in tokenize.generate_tokens(io.StringIO(code).readline):
            n=tokenize.tok_name[t.type]
            if n in("NEWLINE","NL","ENDMARKER","INDENT","DEDENT"): continue
            import keyword
            res["tokens"].append([t.string,"keyword" if keyword.iskeyword(t.string) else {"NAME":"name","NUMBER":"number","STRING":"text","OP":"sign","COMMENT":"comment"}.get(n,"text" if n.startswith("FSTRING") else n.lower())])
    except Exception as e: pass
    try: tree=ast.parse(code); co=compile(tree,"<line>","exec")
    except SyntaxError as e:
        res["err"]=f"Python stops here: {e.msg}. "+("A line such as else, elif or except only makes sense together with the lines around it." if shown.split(":")[0].split(" ")[0] in("else","elif","except","finally") else "Nothing has run yet."); return json.dumps(res)
    W={"Assign":"put into a box","AugAssign":"change a box","Call":"call","BinOp":"calculate","Compare":"compare","If":"choice","For":"loop","While":"loop while","Return":"hand back","FunctionDef":"new function","Expr":"do","Name":"name","Constant":"value","Attribute":"part of","Subscript":"look up","List":"list","Dict":"dictionary","Tuple":"group","JoinedStr":"text with gaps","FormattedValue":"fill gap","Import":"fetch toolbox","ImportFrom":"fetch toolbox","BoolOp":"combine","UnaryOp":"flip","arguments":"inputs","arg":"input"}
    SKIP=(ast.Load,ast.Store,ast.Del,ast.Pass)
    def walk(n,d):
        nm=type(n).__name__; x=getattr(n,"id",None) or getattr(n,"attr",None) or getattr(n,"arg",None) or getattr(n,"name",None)
        if isinstance(n,ast.Constant): x=repr(n.value)
        if isinstance(n,(ast.BinOp,ast.AugAssign)): x=type(n.op).__name__
        if isinstance(n,ast.Compare): x=", ".join(type(o).__name__ for o in n.ops)
        if isinstance(n,ast.BoolOp): x=type(n.op).__name__
        res["tree"].append([d,nm,W.get(nm,""),str(x or "")[:40]])
        for c in ast.iter_child_nodes(n):
            if not isinstance(c,SKIP+(ast.operator,ast.cmpop,ast.boolop,ast.unaryop)): walk(c,d+1)
    for n in tree.body: walk(n,0)
    B={"+":operator.add,"-":operator.sub,"*":operator.mul,"/":operator.truediv,"//":operator.floordiv,"%":operator.mod,"**":operator.pow,"&":operator.and_,"|":operator.or_,"^":operator.xor,"<<":operator.lshift,">>":operator.rshift}
    C={"==":operator.eq,"!=":operator.ne,"<":operator.lt,">":operator.gt,"<=":operator.le,">=":operator.ge}
    E={"RESUME":"get ready","LOAD_CONST":"fetch a fixed value","LOAD_NAME":"look up a name, fetch what it points to","PUSH_NULL":"leave a marker for the call","BINARY_OP":"take two values, calculate, put the result back","STORE_NAME":"take the value, give it this name","CALL":"run the function with the values above it","POP_TOP":"throw the unused answer away","RETURN_CONST":"finished","RETURN_VALUE":"finished","COMPARE_OP":"take two values, answer True or False","LOAD_ATTR":"find this part of the object","BINARY_SUBSCR":"look up inside a list or dictionary","BUILD_LIST":"collect values into a list","BUILD_TUPLE":"collect values into a group","BUILD_MAP":"collect pairs into a dictionary","BUILD_CONST_KEY_MAP":"collect values into a dictionary","FORMAT_VALUE":"turn a value into text","BUILD_STRING":"glue texts together","CONTAINS_OP":"is it in there?","POP_JUMP_IF_FALSE":"if False, jump ahead","POP_JUMP_IF_TRUE":"if True, jump ahead","GET_ITER":"get ready to go through it one by one","FOR_ITER":"take the next one, or leave the loop","MAKE_FUNCTION":"wrap the code up as a function","IMPORT_NAME":"load a toolbox","KW_NAMES":"note the names of the inputs","STORE_SUBSCR":"store inside a list or dictionary","LIST_EXTEND":"add several values to the list"}
    st=[]; live=True; out=_Out(); sys.stdout=out
    def show(v):
        if v is _NULL: return "marker"
        if callable(v): return getattr(v,"__name__","function")+"()"
        try: r=repr(v)
        except Exception: r="?"
        return r if len(r)<44 else r[:41]+"..."
    try:
        for i in dis.get_instructions(co):
            o,a=i.opname,i.arg
            if o=="CACHE": continue
            if live:
                try:
                    if o in("RESUME","NOP"): pass
                    elif o=="PUSH_NULL": st.append(_NULL)
                    elif o=="LOAD_CONST": st.append(i.argval)
                    elif o=="LOAD_NAME":
                        if i.argval in ns: st.append(ns[i.argval])
                        elif hasattr(builtins,i.argval): st.append(getattr(builtins,i.argval))
                        else: raise NameError(f"name '{i.argval}' is not defined")
                    elif o=="BINARY_OP": y=st.pop();x=st.pop();st.append(B[i.argrepr.rstrip("=") or i.argrepr](x,y))
                    elif o=="COMPARE_OP": y=st.pop();x=st.pop();st.append(C[i.argrepr](x,y))
                    elif o=="CONTAINS_OP": y=st.pop();x=st.pop();st.append((x in y)!=bool(a))
                    elif o=="BINARY_SUBSCR": y=st.pop();x=st.pop();st.append(x[y])
                    elif o=="STORE_NAME": ns[i.argval]=st.pop()
                    elif o=="LOAD_ATTR":
                        v=getattr(st.pop(),i.argval)
                        if a&1: st.append(_NULL)
                        st.append(v)
                    elif o=="CALL":
                        args=st[len(st)-a:] if a else []; del st[len(st)-a:]
                        y=st.pop();x=st.pop();st.append(y(*args) if x is _NULL else x(y,*args))
                    elif o=="FORMAT_VALUE":
                        spec=st.pop() if a&4 else ""; v=st.pop(); v={0:v,1:str(v),2:repr(v),3:ascii(v)}[a&3]; st.append(format(v,spec))
                    elif o=="BUILD_STRING": x=st[len(st)-a:];del st[len(st)-a:];st.append("".join(x))
                    elif o in("BUILD_LIST","BUILD_TUPLE"): x=st[len(st)-a:] if a else [];del st[len(st)-a:];st.append(x if o=="BUILD_LIST" else tuple(x))
                    elif o=="LIST_EXTEND": x=st.pop();st[-a].extend(x)
                    elif o=="POP_TOP": st.pop()
                    elif o in("RETURN_CONST","RETURN_VALUE"): st.clear()
                    else: live=False; res["note"]=f"From {o} on, only the steps are shown, without the values."
                except Exception as e:
                    live=False; res["note"]=f"{type(e).__name__}: {e}. A real run would stop at this step."
            res["ops"].append([o,i.argrepr if o!="RESUME" else "",E.get(o,""),[show(v) for v in st] if live else None,len(out.getvalue())])
    finally: sys.stdout=old
    res["out"]=out.getvalue()
    return json.dumps(res)
`;
const ready=loadPyodide({indexURL:'vendor/pyodide/'}).then(p=>{p.runPython(BOOT);postMessage({ready:true});return p});
ready.catch(e=>postMessage({fatal:String(e)}));
onmessage=async e=>{const p=await ready;postMessage({started:e.data.id});const x=e.data.line!=null,f=p.globals.get(x?'_xray':'_run');const r=JSON.parse(x?f(e.data.src,e.data.line):f(e.data.src,!!e.data.trace));f.destroy();postMessage({id:e.data.id,...r})};
