import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter} from 'react-router-dom';
import {api} from './api';
function App(){
 const [message,setMessage]=useState('Not checked yet');
 return <main style={{fontFamily:'system-ui',maxWidth:600,margin:'60px auto',padding:20}}><h1>FFP Management System</h1><p>Phase 3 connection test</p><button onClick={async()=>{try{const result=await api('/db-check');setMessage(result.database);}catch(e){setMessage(e.message);}}}>Check database connection</button><p>{message}</p></main>;
}
createRoot(document.getElementById('root')).render(<BrowserRouter><App/></BrowserRouter>);
