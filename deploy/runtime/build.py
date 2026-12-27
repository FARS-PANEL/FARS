"""Build the ELF entry point using the same interpreter as the installed environment."""
import marshal,subprocess,sys,sysconfig,tempfile
from pathlib import Path
src=Path('main.py')
payload=marshal.dumps(compile(src.read_bytes(),'main.py','exec'))
prefix=Path(sys.base_prefix)
with tempfile.TemporaryDirectory() as td:
    c=Path(td)/'panel.c'
    c.write_text("""
#include <Python.h>
#include <marshal.h>
static const unsigned char code[]={"""+','.join(map(str,payload))+"""};
int main(int argc,char **argv){
 int test=(argc==2 && strcmp(argv[1],"--self-test")==0);
 PyConfig config;
 PyConfig_InitPythonConfig(&config);
 PyStatus s=PyConfig_SetBytesString(&config,&config.program_name,argv[0]);
 if(!PyStatus_Exception(s))s=PyConfig_SetBytesArgv(&config,1,argv);
 if(!PyStatus_Exception(s))s=Py_InitializeFromConfig(&config);
 PyConfig_Clear(&config);
 if(PyStatus_Exception(s))Py_ExitStatusException(s);
 PyObject *main=PyImport_AddModule("__main__");
 PyObject *dict=PyModule_GetDict(main);
 PyObject *obj=PyMarshal_ReadObjectFromString((const char*)code,sizeof(code));
 if(!obj || PyRun_SimpleString("import sys,os;sys.path.insert(0,os.getcwd());__file__=os.path.abspath('main.py')")!=0){PyErr_Print();return 1;}
 if(test){if(PyRun_SimpleString("import uvicorn,asyncmy,cryptography,dotenv;print('FARS binary OK')")!=0)return 1;return Py_FinalizeEx()<0?1:0;}
 PyObject *result=PyEval_EvalCode(obj,dict,dict);
 if(!result){PyErr_Print();return 1;}
 return Py_FinalizeEx()<0?1:0;
}
""")
    v=sysconfig.get_python_version()
    lib=prefix/'lib'
    subprocess.run(['cc','-O2','-fPIE','-pie','-Wl,-z,relro,-z,now','-I'+sysconfig.get_path('include'),str(c),'-L'+str(lib),'-Wl,-rpath,'+str(lib),'-lpython'+v,'-o','.venv/bin/fars-binary'],check=True)
