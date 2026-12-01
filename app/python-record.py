import sys, json, io, contextlib, itertools, types
def record(source, inputs):
    steps, identities, keep = [], {}, []
    output = io.StringIO()
    class Limit(Exception): pass
    def trace(frame, event, arg):
        if frame.f_code.co_filename != '<learner>' or event not in ('line','call','return','exception'): return trace
        if len(steps) >= 250: raise Limit()
        heap = {}
        def ref(v):
            t = type(v)
            if t in (int,float,bool,str,bytes,type(None),complex): return repr(v)[:180]
            addr = id(v)
            if addr not in identities:
                identities[addr] = 'Object ' + str(len(identities)+1)
                keep.append(v)
            key = identities[addr]
            if key in heap or len(heap)>=40: return key
            card = heap[key] = {'type':t.__name__, 'fields':{}}
            if t is dict: items=v.items()
            elif t in (list,tuple,set,frozenset): items=enumerate(v)
            elif t in (types.ModuleType,types.FunctionType,type): items=[]
            else:
                try: items=object.__getattribute__(v,'__dict__').items()
                except (AttributeError,TypeError): items=[]
            for k,val in itertools.islice(items,16):
                label=str(k)[:100] if type(k) in (str,int,bool,float) else ref(k)
                card['fields'][label]=ref(val)
            return key
        frames=[]
        f=frame
        while f and len(frames)<16:
            if f.f_code.co_filename=='<learner>':
                frames.append({'name':f.f_code.co_name,'line':f.f_lineno,'vars':{k:ref(v) for k,v in itertools.islice(((k,v) for k,v in f.f_locals.items() if not k.startswith('__') and k!='input'),40)}})
            f=f.f_back
        detail=ref(arg) if event=='return' else arg[0].__name__ if event=='exception' else ''
        steps.append(dict(line=frame.f_lineno,event=event,detail=detail,frames=frames,heap=heap,output=output.getvalue()[-2000:]))
        return trace
    feed=iter(inputs.splitlines())
    def read(prompt=''):
        print(prompt,end='')
        try: return next(feed)
        except StopIteration: raise EOFError('Add another input line')
    message=''
    try:
        with contextlib.redirect_stdout(output):
            sys.settrace(trace)
            exec(compile(source,'<learner>','exec'),{'__name__':'__main__','input':read})
    except Limit: message='Recording limit reached at 250 events.'
    except BaseException as error: message=type(error).__name__+': '+str(error)
    finally: sys.settrace(None)
    return json.dumps(dict(steps=steps,message=message))
