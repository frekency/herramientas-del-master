// Cuentas sin contraseña: el DM crea la del jugador con su correo (función segura en Supabase) y todo el mundo entra con el código que le llega ahí.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {read,PAGE} from './lib.mjs';

const FN=read('supabase/functions/crear-jugador/index.ts');
test('la función exige sesión y marca DM antes de crear nada, y la campaña tiene que ser del DM',()=>{
  const iDm=FN.indexOf("rpc('es_dm')"),iCrea=FN.indexOf('createUser');
  assert.ok(iDm>0&&iCrea>iDm,'comprueba es_dm antes de crear el usuario');
  assert.match(FN,/if \(esDm !== true\) return json\(\{ error: '[^']+' \}, 403\)/);
  assert.match(FN,/\.eq\('master_id', u\.user\.id\)/);
  assert.match(FN,/\^\[A-Za-z0-9_\.-\]\{3,24\}\$/);
  assert.doesNotMatch(FN,/SERVICE_ROLE_KEY['"]?\)?\s*[,;]?\s*\n?.*Authorization/,'la clave de servicio no se usa como cabecera del llamante');
});
test('la función exige un correo y crea la cuenta ya confirmada y sin contraseña: así le llega el código',()=>{
  const iCorreo=FN.indexOf('hace falta un correo válido'),iCrea=FN.indexOf('createUser');
  assert.ok(iCorreo>0&&iCrea>iCorreo,'sin un correo válido no se crea nada');
  assert.match(FN,/createUser\(\{\s*email: correo,\s*email_confirm: true,/);
  assert.match(FN,/'email_exists'\) return json\(\{ error: '[^']+' \}, 409\)/,'un correo que ya tiene cuenta se dice claro');
  assert.doesNotMatch(FN,/password|cambiar_pass/i);
});
test('la app entra solo con el correo y el código: ni contraseñas ni cuentas creadas desde el acceso',()=>{
  assert.match(PAGE,/signInWithOtp\(\{email:correo,options:\{shouldCreateUser:false\}\}\)/);
  assert.match(PAGE,/verifyOtp\(\{email:[^}]*,token,type:'email'\}\)/);
  assert.doesNotMatch(PAGE,/signInWithPassword|auth\.signUp|resetPasswordForEmail|updateUser|cambiar_pass|autocomplete="current-password"/);
  assert.match(PAGE,/SB\.functions\.invoke\('crear-jugador',\{body:\{usuario,email,/);
});
test('el correo que se pega en Supabase lleva el código, y ningún enlace (con el enlace no se entra)',()=>{
  const c=read('supabase/emails/codigo.html');
  assert.match(c,/\{\{ \.Token \}\}/);assert.doesNotMatch(c,/ConfirmationURL|href/i);
});
test('la sesión que trae el enlace de una invitación se quita de la dirección: mientras siguiera ahí, el cliente borraría la guardada en cada carga',()=>{
  const en=read('js/entrada.js'),m=/if\(\/(.+)\/\.test\(location\.hash\)\)history\.replaceState\(null,'',location\.pathname\+location\.search\);/.exec(en);
  assert.ok(m&&m.index<en.indexOf('const conAuth='),'se quita antes de mirar si hay sesión y de crear el cliente');
  const re=new RegExp(m[1]);
  for(const h of ['#access_token=abc&expires_in=3600&type=invite','#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid'])assert.ok(re.test(h),h);
  for(const h of ['','#jugadores','#mesa-master/cuenta','#personajes/access_token'])assert.ok(!re.test(h),h);
});
