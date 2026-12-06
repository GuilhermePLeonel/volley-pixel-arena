export const attackLanes=[
 {id:'outside',label:'Ponteiro · P4',index:2,x:1.9,z:-3.2,time:1.55},
 {id:'middle',label:'Central · P3',index:1,x:1.75,z:0,time:1.15},
 {id:'opposite',label:'Oposto · P2',index:3,x:1.9,z:3.2,time:1.55},
 {id:'pipe',label:'Ataque de fundo · P6',index:5,x:4.25,z:0,time:1.55},
 {id:'back-right',label:'Ataque de fundo · P1',index:3,rotation:3,x:4.25,z:2.8,time:1.55},
];

const attackGuide=[
 ['Preparação','Acompanhe o passe do líbero e abra espaço para a passada. Quando a bola sair das mãos do levantador, faça a aproximação para atacar.'],
 ['Largada','Mire no outro lado e bata do chão.'],
 ['Cortada média','Salte e bata durante a subida ou a descida, fora da janela dourada.'],
 ['Cortada máxima','Bata quando o contorno dourado aparecer, perto do topo do salto.'],
 ['Cortada azul','Corra antes de saltar e bata na janela dourada. No fundo, salte atrás da linha dos 3 m e mire mais fundo.'],
];

export const serveGuide=[
 ['Saque parado','Mire no campo oposto e bata com a bola na mão.'],
 ['Saque viagem','Pressione Espaço (Lançar no celular) para jogar a bola à frente. Depois mova-se, pressione Espaço de novo para saltar e bata quando alcançar a bola.'],
 ['Saque azul','Depois de lançar, espere a bola chegar perto do topo. Avance um pouco, salte ainda atrás da linha de fundo e continue avançando no ar. Bata na janela dourada.'],
];

export const drills={
 attack:{label:'Ataque',position:'Posição de ataque',options:attackLanes,variation:'Altura e tempo',variations:[
  {id:'standard',label:'Padrão'},{id:'high',label:'Bola alta'},{id:'quick',label:'Bola rápida'},
 ],guide:attackGuide},
 defense:{label:'Defesa',position:'Atacante adversário',options:attackLanes,guide:[
  ['Defesa de fundo','Leia o levantamento e mova-se para a trajetória da cortada. Mire dentro do seu campo para defender. Quando a bola cair no seu alcance, a defesa é automática. Você também pode bater manualmente.'],
 ]},
 block:{label:'Bloqueio',position:'Atacante adversário',options:attackLanes,guide:[
  ['Bloqueio','Acompanhe o atacante na rede e salte pouco antes de a bola cruzar. O bloqueio acontece quando você intercepta a bola no ar, sem apertar o botão de bater.'],
 ]},
 serve:{label:'Saque',guide:serveGuide},
 set:{label:'Levantamento',position:'Posição inicial',options:[
  {id:'net',label:'Na rede'},{id:'back-1',label:'Infiltração · P1'},
  {id:'back-6',label:'Infiltração · P6'},{id:'back-5',label:'Infiltração · P5'},
 ],guide:[
  ['Segundo toque','Depois do passe, vá ao encontro da bola perto da rede. Mire no seu campo, na direção do atacante que quiser acionar, e bata para levantar.'],
  ['Infiltração','Escolha uma posição de fundo para começar atrás da linha dos 3 m e correr até a zona de levantamento.'],
 ]},
};
