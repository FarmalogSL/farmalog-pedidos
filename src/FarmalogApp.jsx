import React,{useEffect,useMemo,useState}from"react";
import{Search,ShoppingCart,History,LogOut,Plus,Trash2,Download}from"lucide-react";
const cooperativas=["ALLIANCE HEALTHCARE","BIDAFARMA","COFARES","HEFAME","COFARCA","COFEX","COOP. ALMERIENSE","DISFARO","COFARCU","RIOFARCO","CENFARTE","COFARTE","NOVALTIA","NAFARCO","DFG","COFAS","COFANO"];
function parseCsvLine(row){const v=[];let c="",q=false;for(let i=0;i<row.length;i++){const ch=row[i];if(ch==='"'){if(q&&row[i+1]==='"'){c+='"';i++}else q=!q}else if(ch===';'&&!q){v.push(c);c=""}else c+=ch}v.push(c);return v}
const csvCell=v=>`"${String(v??"").replaceAll('"','""')}"`;
const clave=f=>String(f?.nif||f?.codigoCooperativa||f?.nombre||"").trim().toUpperCase();
export default function FarmalogApp(){
 const[logged,setLogged]=useState(false),[usuario,setUsuario]=useState(""),[password,setPassword]=useState("");
 const usuariosPermitidos = [
  "ADMIN",
  "BELEN",
  "ISABEL",
  "ZULIMA",
  "MIGUEL ANGEL"
];

const esAdmin =
  usuario.trim().toUpperCase() === "ADMIN";
 const[query,setQuery]=useState(""),[farmacia,setFarmacia]=useState(null),[coop,setCoop]=useState("BIDAFARMA"),[codigo,setCodigo]=useState("");
 const[lineas,setLineas]=useState([{cn:"",presentacion:"",unidades:1,descuento:""}]),[pedidos,setPedidos]=useState([]),[vista,setVista]=useState("pedido"),[mensaje,setMensaje]=useState("");
 const [pedidoSeleccionado,setPedidoSeleccionado]=useState(null);
 const pedidosHoy = pedidos.filter(p => {
  const hoy = new Date().toISOString().slice(0,10);
  return String(p.fecha || "").startsWith(hoy);
}).length;

const pedidosMes = pedidos.filter(p => {
  const ahora = new Date();
  const mes = `${ahora.getFullYear()}-${String(ahora.getMonth()+1).padStart(2,"0")}`;
  return String(p.fecha || "").startsWith(mes);
}).length;

const farmaciasTrabajadas = new Set(
  pedidos.map(p => p.farmacia_clave)
).size;
 
 const[farmacias,setFarmacias]=useState([]),[productos,setProductos]=useState([]),[estado,setEstado]=useState("Cargando maestro...");
 useEffect(()=>{fetch("/farmacias.csv").then(r=>r.text()).then(t=>{const rows=t.replace(/^\uFEFF/,"").split(/\r?\n/).filter(Boolean),h=parseCsvLine(rows[0]),ix=n=>h.indexOf(n);const d=rows.slice(1).map(parseCsvLine).filter(r=>r[ix("Nombre")]).map(r=>({codigoCooperativa:r[ix("CODIGO COOPERATIVA")]||"",nif:r[ix("NIF")]||"",nombre:r[ix("Nombre")]||"",direccion:r[ix("Direccion")]||"",localidad:r[ix("localidad")]||"",provincia:r[ix("provincia")]||"",cp:r[ix("cod. Postal")]||"",telefono:r[ix("Telefono")]||"",email:r[ix("Email")]||""}));setFarmacias(d);setEstado(`${d.length.toLocaleString("es-ES")} farmacias cargadas`)}).catch(()=>setEstado("Error cargando maestro"))},[]);
 useEffect(()=>{fetch("/productos.csv").then(r=>r.text()).then(t=>{const rows=t.replace(/^\uFEFF/,"").split(/\r?\n/).filter(Boolean),h=parseCsvLine(rows[0]),ix=n=>h.indexOf(n);setProductos(rows.slice(1).map(parseCsvLine).filter(r=>r[ix("Código Nacional")]).map(r=>({cn:(r[ix("Código Nacional")]||"").trim(),producto:r[ix("PRODUCTO")]||"",formato:r[ix("FORMATO")]||""})))}).catch(()=>{})},[]);
 
 useEffect(()=>{
  fetch(
  `/api/listarPedidos?delegado=${encodeURIComponent(
    usuario.trim().toUpperCase()
  )}`
)
    .then(r=>r.json())
    .then(d=>{
      
      setPedidos(d||[]);
    })
    .catch(e=>{
      console.error(e);
    });
},[usuario]);

 const matches=useMemo(()=>{const q=query.trim().toLowerCase();if(q.length<2)return[];return farmacias.filter(f=>[f.nombre,f.direccion,f.localidad,f.provincia,f.cp,f.nif,f.codigoCooperativa].some(v=>String(v||"").toLowerCase().includes(q))).slice(0,30)},[query,farmacias]);
 const seleccionar=async f=>{setFarmacia({...f});setQuery(f.nombre);setCodigo(f.codigoCooperativa||"");setMensaje("");try{const r=await fetch(`/api/datos?clave=${encodeURIComponent(clave(f))}&cooperativa=${encodeURIComponent(coop)}`);if(r.ok){const d=await r.json();if(d.farmacia)setFarmacia(x=>({...x,nombre:d.farmacia.nombre||x.nombre,nif:d.farmacia.nif||x.nif,direccion:d.farmacia.direccion||x.direccion,cp:d.farmacia.cp||x.cp,localidad:d.farmacia.localidad||x.localidad,provincia:d.farmacia.provincia||x.provincia,telefono:d.farmacia.telefono||x.telefono,email:d.farmacia.email||x.email}));if(d.codigo)setCodigo(d.codigo)}}catch{}};
 useEffect(()=>{if(farmacia)fetch(`/api/datos?clave=${encodeURIComponent(clave(farmacia))}&cooperativa=${encodeURIComponent(coop)}`).then(r=>r.ok?r.json():null).then(d=>d&&setCodigo(d.codigo||farmacia.codigoCooperativa||"")).catch(()=>{})},[coop]);
 const campo=(k,v)=>setFarmacia(f=>({...f,[k]:v}));
 const cambiarCn=(i,cn)=>{const prod=productos.find(x=>x.cn===cn.trim());setLineas(a=>a.map((x,j)=>j===i?{...x,cn,presentacion:prod?`${prod.producto}${prod.formato?` · ${prod.formato}`:""}`:""}:x))};
 const faltan=()=>{if(!farmacia)return["Farmacia"];const a=[];if(!farmacia.nombre)a.push("Farmacia");if(!farmacia.nif)a.push("CIF / NIF");if(!farmacia.direccion)a.push("Dirección");if(!farmacia.cp)a.push("CP");if(!farmacia.localidad)a.push("Localidad");if(!farmacia.provincia)a.push("Provincia");if(!coop)a.push("Cooperativa");if(!codigo)a.push("Código cooperativista");if(!farmacia.telefono&&!farmacia.email)a.push("Teléfono o email");if(!lineas.some(l=>l.cn))a.push("CN");return a};
 const registrar=async()=>{const f=faltan();if(f.length){setMensaje(`Falta completar: ${f.join(", ")}.`);return}
  const pedido={
  id:crypto.randomUUID(),
  farmacia,
  cooperativa:coop,
  codigoCooperativista:codigo,
  delegado: usuario.trim().toUpperCase(),,
  lineas:lineas.filter(l=>l.cn)
};
                          
 const r=await fetch("/api/pedido",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(pedido)});if(!r.ok){setMensaje("No se pudo guardar el pedido.");return}setPedidos(p => [
  {...pedido,fecha:new Date().toLocaleString("es-ES"),estado:"Registrado"},
  ...(Array.isArray(p) ? p : [])
]);setMensaje("Pedido guardado y datos actualizados.");setLineas([{cn:"",presentacion:"",unidades:1,descuento:""}])};
 const probarCorreo=async()=>{setMensaje("Enviando correo de prueba...");try{const r=await fetch("/api/enviar-prueba",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({to:"oscarpfmail@gmail.com"})});const d=await r.json();setMensaje(r.ok&&d.ok?"Correo de prueba enviado a oscarpfmail@gmail.com.":`Error de correo: ${d.error||"No se pudo enviar"}`)}catch(e){setMensaje(`Error de correo: ${e.message}`)}};
 const exportar=()=>{const f=faltan();if(f.length){setMensaje(`Falta completar: ${f.join(", ")}.`);return}const cab=["Farmacia","NIF","Código Cooperativa","CN","Presentación","Unidades","Descuento","Provincia"],rows=lineas.filter(l=>l.cn).map(l=>[farmacia.nombre,farmacia.nif,codigo,l.cn,l.presentacion,l.unidades,l.descuento,farmacia.provincia]);const blob=new Blob(["\uFEFF"+[cab,...rows].map(r=>r.map(csvCell).join(";")).join("\r\n")],{type:"text/csv;charset=utf-8"}),u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=`pedido_${coop.replaceAll(" ","_")}_${Date.now()}.csv`;a.click();URL.revokeObjectURL(u)};
 if(!logged)return <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6"><div className="w-full max-w-md bg-white rounded-2xl p-8"><div className="text-3xl font-bold text-blue-950">FARMALOG</div><p className="text-slate-500 mb-6">Gestor de pedidos</p><input className="w-full border rounded-xl p-3 mb-3" placeholder="Usuario" value={usuario} onChange={e=>setUsuario(e.target.value)}/><input type="password" className="w-full border rounded-xl p-3 mb-5" placeholder="Contraseña" value={password} onChange={e=>setPassword(e.target.value)}/><button className="w-full bg-blue-900 text-white rounded-xl p-3" onClick={() => {
  const usuarioNormalizado =
    usuario.trim().toUpperCase();

  if (
    usuariosPermitidos.includes(usuarioNormalizado) &&
    password === "Farmalog2026"
  ) {
    setLogged(true);
  } else {
    alert("Usuario o contraseña incorrectos");
  }
}}>Acceder</button><p className="text-xs text-slate-400 mt-4">{estado}</p></div></div>;
 return <div className="min-h-screen bg-slate-100"><header className="bg-blue-950 text-white px-6 py-4 flex justify-between"><b className="text-2xl">FARMALOG</b><button onClick={()=>setLogged(false)}><LogOut className="inline mr-2" size={17}/>Salir</button></header><main className="max-w-6xl mx-auto p-6"><div className="flex gap-2 mb-6"><button onClick={()=>setVista("pedido")} className="bg-white px-4 py-2 rounded-xl">
  Nuevo pedido
</button>

<button onClick={()=>setVista("historico")} className="bg-white px-4 py-2 rounded-xl">
  Histórico
</button>
<button
  onClick={()=>setVista("dashboard")}
  className="bg-white px-4 py-2 rounded-xl"
>
  Dashboard
</button>
<button
  onClick={()=>setVista("dashboard")}
  className="bg-white px-4 py-2 rounded-xl"
>
  Dashboard
</button>

<button onClick={probarCorreo} className="bg-amber-400 text-slate-950 px-4 py-2 rounded-xl font-semibold">
  Probar correo
</button></div>{vista==="pedido"?<div className="space-y-5"><section className="bg-white rounded-2xl p-6"><h2 className="font-bold text-lg mb-4">Datos de la farmacia</h2><div className="relative mb-4"><Search className="absolute left-3 top-3 text-slate-400" size={18}/><input className="w-full border rounded-xl py-2.5 pl-10" placeholder="Buscar farmacia..." value={query} onChange={e=>{setQuery(e.target.value);setFarmacia(null)}}/>{matches.length>0&&<div className="absolute z-10 bg-white border w-full max-h-80 overflow-auto">{matches.map((f,i)=><button key={i} className="block w-full text-left p-3 border-b" onClick={()=>seleccionar(f)}><b>{f.nombre}</b> · {f.localidad}</button>)}</div>}</div>{farmacia&&<div className="grid md:grid-cols-2 gap-3"><label><span className="text-sm font-semibold">Farmacia *</span><input className="w-full border rounded-lg p-2 mt-1" value={farmacia.nombre||""} onChange={e=>campo("nombre",e.target.value)}/></label><label><span className="text-sm font-semibold">CIF / NIF *</span><input className="w-full border-2 border-blue-300 rounded-lg p-2 mt-1" placeholder="Introducir CIF / NIF" value={farmacia.nif||""} onChange={e=>campo("nif",e.target.value.toUpperCase())}/></label><label className="md:col-span-2"><span className="text-sm font-semibold">Dirección *</span><input className="w-full border rounded-lg p-2 mt-1" value={farmacia.direccion||""} onChange={e=>campo("direccion",e.target.value)}/></label><label><span className="text-sm font-semibold">CP *</span><input className="w-full border rounded-lg p-2 mt-1" value={farmacia.cp||""} onChange={e=>campo("cp",e.target.value)}/></label><label><span className="text-sm font-semibold">Localidad *</span><input className="w-full border rounded-lg p-2 mt-1" value={farmacia.localidad||""} onChange={e=>campo("localidad",e.target.value)}/></label><label><span className="text-sm font-semibold">Provincia *</span><input className="w-full border rounded-lg p-2 mt-1" value={farmacia.provincia||""} onChange={e=>campo("provincia",e.target.value)}/></label><label><span className="text-sm font-semibold">Teléfono</span><input className="w-full border rounded-lg p-2 mt-1" value={farmacia.telefono||""} onChange={e=>campo("telefono",e.target.value)}/></label><label><span className="text-sm font-semibold">Email</span><input type="email" className="w-full border rounded-lg p-2 mt-1" value={farmacia.email||""} onChange={e=>campo("email",e.target.value)}/></label></div>}</section><section className="bg-white rounded-2xl p-6"><label className="font-semibold">Cooperativa *</label><select className="w-full border rounded-xl p-3 mt-2" value={coop} onChange={e=>setCoop(e.target.value)}>{cooperativas.map(c=><option key={c}>{c}</option>)}</select><label className="font-semibold block mt-4">Código cooperativista *</label><input className="w-full border rounded-xl p-3 mt-2" value={codigo} onChange={e=>setCodigo(e.target.value)}/></section><section className="bg-white rounded-2xl p-6"><div className="flex justify-between mb-4"><b>Líneas del pedido</b><button onClick={()=>setLineas(l=>[...l,{cn:"",presentacion:"",unidades:1,descuento:""}])}><Plus className="inline" size={17}/> Añadir</button></div>{lineas.map((l,i)=><div key={i} className="grid grid-cols-12 gap-2 mb-2"><input className="col-span-3 border p-2" placeholder="CN" value={l.cn} onChange={e=>cambiarCn(i,e.target.value)}/><input className="col-span-4 border p-2 bg-slate-50" value={l.presentacion} readOnly placeholder="Presentación"/><input type="number" className="col-span-2 border p-2" value={l.unidades} onChange={e=>setLineas(a=>a.map((x,j)=>j===i?{...x,unidades:e.target.value}:x))}/><input className="col-span-2 border p-2" placeholder="Dto. %" value={l.descuento} onChange={e=>setLineas(a=>a.map((x,j)=>j===i?{...x,descuento:e.target.value}:x))}/><button onClick={()=>setLineas(a=>a.filter((_,j)=>j!==i))}><Trash2 size={17}/></button></div>)}</section>{mensaje&&<div className="bg-amber-50 p-3 rounded-xl">{mensaje}</div>}<div className="flex justify-end gap-2"><button onClick={exportar} className="bg-blue-700 text-white px-5 py-3 rounded-xl"><Download className="inline mr-2" size={17}/>Exportar CSV</button><button onClick={registrar} className="bg-emerald-600 text-white px-5 py-3 rounded-xl">Registrar pedido</button></div></div>:<section className="bg-white p-6 rounded-2xl"><h2 className="font-bold text-xl mb-4">Histórico Histórico de pedidos
</h2>{pedidos.length ? (
<table className="w-full text-sm">
<thead>
<tr className="border-b font-semibold">
<th className="text-left p-2">Fecha</th>
<th className="text-left p-2">Farmacia</th>
<th className="text-left p-2">Código Coop.</th>
<th className="text-left p-2">Cooperativa</th>
<th className="text-left p-2">Estado</th>
</tr>
</thead>
<tbody>
{pedidos.map(p=>(
<tr
  key={p.id}
  className="border-b cursor-pointer hover:bg-slate-50"
  onClick={()=>setPedidoSeleccionado(p)}
>
<td className="p-2">
  {p.farmacia?.nombre || p.farmacia_clave}
</td>

<td className="p-2">
  {p.codigo_cooperativista || p.codigoCooperativista}
</td>

<td className="p-2">
  {p.cooperativa}
</td>

<td className="p-2">
  {p.estado}
</td>
</tr>
))}
</tbody>
</table>
) : (
  <p className="text-slate-500">
    Todavía no hay pedidos registrados en esta sesión.
  </p>
)}

{pedidoSeleccionado && (
  <div className="mt-6 bg-blue-50 rounded-xl p-4 border">
    <h3 className="font-bold text-lg mb-3">
      Detalle del pedido
    </h3>

    <div>
      <b>Fecha:</b> {new Date(pedidoSeleccionado.fecha).toLocaleString("es-ES")}
    </div>

    <div>
      <b>Farmacia:</b> {pedidoSeleccionado.farmacia?.nombre || pedidoSeleccionado.farmacia_clave}
    </div>

    <div>
      <b>Código cooperativista:</b> {pedidoSeleccionado.codigo_cooperativista || pedidoSeleccionado.codigoCooperativista || "-"}
    </div>

    <div>
      <b>Cooperativa:</b> {pedidoSeleccionado.cooperativa}
    </div>

    <div>
      <b>Estado:</b> {pedidoSeleccionado.estado}
    </div>

    <button
      className="mt-4 bg-slate-700 text-white px-4 py-2 rounded-lg"
      onClick={() => setPedidoSeleccionado(null)}
    >
      Cerrar
</button>
  </div>
)}
</section>}
</main>
</div>;
}
