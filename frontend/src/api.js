const base = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export async function api(path, options = {}) {
  const token = sessionStorage.getItem('ffp_token');
  const response = await fetch(base + path,{...options,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`} : {}),...options.headers}});
  const data = await response.json();
  if (!response.ok) { if(response.status===401) sessionStorage.removeItem('ffp_token'); throw new Error(data.error || 'Request failed'); }
  return data;
}
