// Estado de las últimas compilaciones de escritorio (flujo «Escritorio» de GitHub Actions): qué versión, Windows y Mac, y qué paso falló.
// Uso: node tools/estado-compilacion.mjs [cuántas, por defecto 5]     (GITHUB_TOKEN opcional: sin él la API pública limita a 60 consultas por hora)
// Se usa tras «sube la versión»: la etiqueta dispara el flujo y tarda unos minutos; Mac a veces no consigue un equipo y se cancela a los 15 minutos
// (entonces basta «Re-run failed jobs» en la pestaña Actions). Sale con código 1 si la última compilación no fue bien.
import {execFileSync} from 'node:child_process';

const N=Math.max(1,Math.min(20,+process.argv[2]||5));
const remoto=execFileSync('git',['remote','get-url','origin'],{encoding:'utf8'}).trim();
const m=remoto.match(/github\.com[:/]([^/]+\/[^/.]+)/);
if(!m){console.error('No encuentro el repositorio de GitHub en «origin»: '+remoto);process.exit(2);}
const repo=m[1];
const cab={'user-agent':'estado-compilacion','accept':'application/vnd.github+json',...(process.env.GITHUB_TOKEN?{authorization:'Bearer '+process.env.GITHUB_TOKEN}:{})};
const api=async r=>{const x=await fetch('https://api.github.com/repos/'+repo+r,{headers:cab});const d=await x.json();
  if(!x.ok)throw new Error((d&&d.message)||x.status+'');return d;};

try{
  const {workflow_runs:runs}=await api('/actions/workflows/escritorio.yml/runs?per_page='+N);
  if(!runs.length){console.log('No hay compilaciones.');process.exit(0);}
  let ultimoBien=null;
  for(const [i,r] of runs.entries()){
    const {jobs}=await api('/actions/runs/'+r.id+'/jobs');
    const partes=jobs.map(j=>{
      const so=j.name.includes('macos')?'Mac':'Windows';
      const mal=(j.steps||[]).find(s=>s.conclusion&&!['success','skipped'].includes(s.conclusion));
      const est=j.status!=='completed'?j.status:(j.conclusion||'?');
      const sin=j.conclusion==='cancelled'&&!(j.steps||[]).length?' (sin llegar a empezar: no hubo equipo)':'';
      return so+': '+est+(mal?' en «'+mal.name+'»':'')+sin;
    });
    const fin=r.status!=='completed'?r.status:(r.conclusion||'?');
    console.log((r.event==='push'?r.head_branch:r.event+' '+r.head_branch).padEnd(14)+' '+fin.padEnd(11)+' '+partes.join(' · ')+'  '+r.created_at.slice(0,16).replace('T',' '));
    if(i===0)ultimoBien=r.status==='completed'?r.conclusion==='success':null;
  }
  process.exit(ultimoBien===false?1:0);
}catch(e){console.error('No se pudo consultar GitHub: '+e.message+(/rate limit/i.test(e.message)?' (prueba con GITHUB_TOKEN o espera una hora)':''));process.exit(2);}
