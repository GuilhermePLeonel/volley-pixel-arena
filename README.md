# VOLLEY RINO

Protótipo de vôlei de quadra para navegador, com quadra em perspectiva, atletas 3D articulados e bola 3D. A jogabilidade arcade usa regras simplificadas.

## Executar localmente

Requisitos: Git, Node.js 24 LTS (ou 22.12+) e npm. A versão recomendada está em `.nvmrc`. Na pasta do projeto:

```sh
npm ci
npm run dev
```

Abra http://127.0.0.1:5173. Ao salvar os arquivos, o Vite atualiza a página local automaticamente. Mantenha o terminal do servidor aberto enquanto estiver desenvolvendo. Para verificar e gerar a versão de produção:

```sh
npm run check
npm run preview
```

O diretório `dist/` contém os arquivos estáticos. `npm run preview` serve esse build para conferência; use `npm run dev` durante a edição.

### Estúdio 3D

Com o servidor de desenvolvimento aberto, acesse [`/studio.html`](http://127.0.0.1:5173/studio.html). A página permite inspecionar os atletas por posição, conferir uniformes, testar as animações quadro a quadro e isolar a bola para ver o giro e os tipos de voo.

Na prévia de atletas, mova com WASD ou com as setas e use o clique direito para testar o mergulho na direção do movimento. Use Shift + clique para posicionar a bola. Os controles de proporção afetam a prévia. Os modelos compartilhados ficam em `src/player-model.js` e `src/court-art.js`.

### Atualizar o código local

Antes de começar novas alterações, com o trabalho anterior salvo em commits:

```sh
npm run sync
npm ci
```

O comando de sincronização usa `git pull --ff-only`: se houver históricos divergentes, ele para para permitir a revisão.

### Enviar alterações e publicar no GitHub Pages

O repositório remoto é https://github.com/GuilhermePLeonel/volley-pixel-arena. O site público é https://guilhermepleonel.github.io/volley-pixel-arena/.

Depois de editar e conferir o jogo localmente, revise os arquivos e crie um commit na branch `main`:

```sh
git status
git diff
git add README.md
git commit -m "Descreva a alteração realizada"
npm run publicar
```

No exemplo, `git add README.md` inclui somente o README. Substitua pelo nome de cada arquivo que deseja enviar. Não inclua senhas, tokens, `node_modules/` ou `dist/`.

`npm run publicar` exige a branch `main` e todas as alterações salvas em commits. Ele verifica se há novidades no remoto, executa os testes, gera o build e envia os commits ao GitHub. A cada push na `main`, o workflow `.github/workflows/pages.yml` valida e publica automaticamente no Pages. A publicação termina quando o workflow ficar verde em https://github.com/GuilhermePLeonel/volley-pixel-arena/actions. No repositório, **Settings → Pages → Source** deve estar em **GitHub Actions**.

As alterações locais aparecem ao salvar. No site público, elas aparecem depois do envio e da conclusão da publicação. Atualize a página no navegador para carregar a nova versão.

O destino de publicação deste repositório é o GitHub Pages.

## Como jogar

Escolha posição e dificuldade e inicie uma partida ou treino. Use WASD para mover em velocidade máxima em relação à câmera e Espaço para pular ou mergulhar como líbero. Mire com o mouse e clique com o botão esquerdo para tocar. Esc abre as opções da partida.

A potência depende do momento do contato. No chão, uma bola enviada ao outro lado sai como largada. Durante a subida ou a descida do salto, sai uma cortada média. O brilho dourado marca a janela de força máxima, dos 230 ms antes do ápice aos 230 ms depois. A cortada máxima do jogador pausa o rally por 0,4 s e deixa um rastro da largura da bola até o próximo contato. A corrida de aproximação pode transformar o ataque laranja em azul. O brilho dourado também indica o ápice do saque viagem.

No seu saque, clique para sacar parado ou pressione Espaço para lançar a bola. Após lançar, mova-se e pressione Espaço novamente para saltar. Para o saque especial azul, salte de trás da linha de fundo, avance no ar e bata quando alcançar a bola com o contorno dourado. No celular, use LANÇAR, o analógico, PULAR e TOCAR.

As cortadas médias, máximas e azuis seguem uma linha reta do contato ao alvo. A mira se ajusta para o fundo conforme a distância da rede e a altura da bola. Se a bola estiver baixa demais para passar mesmo mirando a linha de fundo, a cortada bate na rede.

O cometa azul sai a 29 m/s, 45% mais rápido que uma cortada normal de potência máxima. Adversários também podem acertá-lo na janela alta do salto e o rally segue sem pausa.

Ao vencer a última partida da carreira, o pódio abre com uma animação silenciosa da torcida em pixel art que exibe a letra do canto. A opção PÓDIO no menu reabre a comemoração.

Nas duas primeiras bolas, um contato em queda dentro do alcance também pode gerar uma recepção ou um levantamento automático na direção da mira. O terceiro toque é manual. O círculo verde marca o destino do levantamento e o rótulo identifica o atacante escolhido.

No celular, arraste o analógico da esquerda para andar ou correr e toque em PULAR para saltar ou mergulhar como líbero. Use o botão maior à direita para tocar na bola. Para ajustar a mira, arraste nesse botão e solte no momento da batida. Você também pode tocar na quadra para mirar. O botão de pausa fica no alto da tela. Os controles aceitam toques simultâneos em retrato e paisagem.

## Treinos

Entre em **Treinar** e escolha o exercício. A quadra é a mesma das partidas. Cada tentativa se repete automaticamente e os exercícios não têm placar. **Como treinar** explica os controles e **Parar treino** retorna ao menu.

- **Ataque:** acompanhe o passe do líbero para abrir a passada. Em seguida, o levantador entrega a bola na posição escolhida. Alterne entre o tempo da posição, bola alta e bola rápida.
- **Defesa:** no fundo da sua quadra, mova-se para defender as cortadas do atacante adversário escolhido.
- **Bloqueio:** contra o levantador e o atacante adversários, alinhe-se na rede e salte quando a cortada for passar.
- **Saque:** pratique sozinho o saque parado, o viagem e o especial azul.
- **Levantamento:** jogue com os seis atletas do seu lado. Comece na rede ou infiltre de P1, P6 ou P5 para levantar a partir de um passe da linha de recepção. A mira define o destino do segundo toque.

## Implementado

- Quadra low-poly em Three.js com proporção regulamentar de 18 × 9, projeção visual mais larga e câmera em perspectiva que acompanha a bola suavemente. Rede, antenas listradas, árbitro em plataforma, sombras e 12 jogadores com sprites fornecidos pelo usuário.
- Arquibancadas com torcedores animados em laranja e preto e bandeiras com o escudo fornecido pelo usuário.
- Seleção de atletas por posição, com retratos e sprites individuais fornecidos pelo usuário; os líberos usam uniforme claro e Jefferson acompanha o jogo em pé e comemora os pontos da equipe.
- Bola com visual inspirado na Mikasa V200W, gravidade e trajetórias balísticas, rede, antenas, piso, limite da quadra, mira no chão, indicação de alvo e arco aproximado. A travessia por fora das antenas é considerada falta.
- Jogador selecionável, movimento, corrida, salto, mergulho simplificado, contatos contextuais, força e direção; sons sintéticos.
- Interface adaptável para celular, com analógicos de movimento e mira, salto por toque e carregamento circular de força em gestos multitoque.
- IA local com seis rotações de 5×1, recepção a três, infiltração após o passe, segundo toque de apoio, ataques de rede e fundo, bloqueio e cobertura.
- Rally point, contagem de toques, falta de posição na recepção, restrições de ataque e bloqueio e substituição automática do líbero. O set rápido vai até 7. A partida completa é melhor de cinco sets até 25, com o quinto até 15. Vale a diferença de dois pontos.
- Treino contínuo, pausa e reinício. Os testes verificam física, regras, posições iniciais, seis rotações, contatos e transições de rally.

## Sistema 5×1

A posição oficial avança somente quando o time que recebe conquista o saque. A ordem P1 → P6 → P5 → P4 → P3 → P2 indica a posição do levantador. A posição tática, o destino do movimento e os contatos são decididos separadamente. A rotação e a função oficial de rede ou fundo continuam valendo durante todas as trocas.

Em P1, quando recebe, o ponteiro de posição 2 recua para passar. Depois da recepção, ele se oferece pela saída, o oposto pela entrada e o central pelo meio. Após a primeira devolução, os jogadores buscam suas posições preferenciais em movimento. No saque próprio, o levantador saca e os atacantes de rede já começam distribuídos na entrada, meio e saída, nas funções preferenciais.

O líbero e os dois ponteiros formam a linha de recepção. Na defesa, o líbero cobre a esquerda do fundo, o ponteiro cobre o meio e o levantador ou o oposto assume a direita. As posições se ajustam à origem do ataque e à cobertura do bloqueio.

As formações editáveis ficam em [src/tactics.js](src/tactics.js). As coordenadas são expressas em metros a partir da rede e do centro, pelo lado do time. O coordenador em [src/tactical-play.js](src/tactical-play.js) usa o plano de cada rotação, a trajetória, a posição real dos atletas e a disponibilidade de cada função. Ele avalia o tempo de deslocamento, a altura do contato, a qualidade do passe e o bloqueio inimigo. A IA distribui paralela, diagonal e bola curta, reserva o levantamento ao destinatário e recompõe a cobertura quando o ataque volta do bloqueio. A rotina de movimento em [src/ai.js](src/ai.js) usa desaceleração, histerese na escolha do interceptador e desvio lateral de companheiros.

### Depuração tática

Abra uma partida e pressione **F2**. Também é possível abrir com **?tatica=1** no endereço, inclusive no celular. Escolha a rotação e o time sacador ou acione P4, P3 ou P2 para simular um levantamento seguido de ataque adversário.

O painel mostra a fase atual, a posição oficial por atleta, os alvos, a responsabilidade, a animação e o próximo contato calculado. A quadra mostra setas, a trajetória prevista, os corredores de recepção e defesa, os alvos de levantamento e a posição dos bloqueadores.

### Referências técnicas e regulamentares

- As regras de posição, ordem de rodízio, ataque de fundo e líbero, bloqueio e contatos seguem os capítulos 7, 13, 14 e 19 das [Regras Oficiais de Voleibol FIVB 2025–2028](https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf). No momento do saque, a equipe receptora respeita a ordem relativa e a equipe sacadora pode se organizar livremente dentro da quadra, salvo o sacador. Um toque de bloqueio deixa três contatos disponíveis e qualquer jogador, inclusive quem bloqueou, pode fazer o primeiro.
- As seis rotações, a proteção ao levantador e as infiltrações usam os diagramas de [Volleyball Ireland, 6v6, páginas 55–56](https://www.volleyballireland.com/wp-content/uploads/2020/12/LTPD-6v6-resource.pdf) e os exemplos de [Joe Trinsey, USA Volleyball, sobre saídas de recepção](https://www.youtube.com/watch?v=TWS9W-kJXWA). As coordenadas e a primeira saída em P1 foram adaptadas à quadra e ao exemplo deste projeto.
- A relação entre a origem do ataque, o bloqueio e as linhas de defesa usa o capítulo IX do [Manual de Treinadores da FIVB](https://www.fivb.com/wp-content/uploads/2024/03/FIVB_Coach_Manual_EN.pdf). Os perfis 2–3 e 3–2 são escolhas deste jogo, inspiradas na variação de distância e número de coberturas observada na pesquisa [Analysis of attack coverage in high-level men's volleyball](https://pmc.ncbi.nlm.nih.gov/articles/PMC6006527/).

### Limitações conhecidas

- A arbitragem usa o centro dos pés para a ordem relativa, a altura do centro da bola para inferir contato acima da rede e o plano da rede para detectar bloqueios. Toque na malha por um atleta, invasão central e outras faltas de arbitragem fina ainda ficam fora da simulação. São usadas as regras publicadas de 2025–2028, com as adaptações de controle e pontuação do jogo.
- O líbero substitui o central de fundo entre rallies. O central volta quando sobe à rede ou quando é o sacador da equipe. Quem escolhe jogar como central controla o líbero durante a substituição do atleta. O jogo infere toque ou manchete do líbero humano pela altura do contato na zona de frente. A IA pode optar especificamente pela manchete.
- As animações usam os sprites frontais e traseiros existentes. A cobertura, as escolhas de bola e o alcance de bloqueio são aproximações; a decisão e a trajetória podem mudar com a posição real dos jogadores e o próximo contato.
- O treino contínuo e o painel permitem repetir as situações de jogo. A precisão dos controles e o desempenho variam entre aparelhos e navegadores móveis.

## Arquitetura

O jogo avança em passos de 1/60 s. `src/game.js` coordena partida e ações, `physics.js` integra a bola, `rules.js` controla placar e sequência de contatos, `tactics.js` define as formações, `tactical-play.js` distribui responsabilidades, `ai.js` executa os movimentos, `tactical-debug.js` mostra o plano durante o rally, `view.js` desenha a cena e `main.js` conecta os controles à interface.

## Assets e licenças

O elenco da Rino Finanças inclui Felipe Potter (levantador), Pelé (ponteiro), Ronan e Lionel (opostos), Lucas (central) e Gabe (líbero). Seus retratos e suas folhas de animação foram gerados a partir das referências visuais fornecidas pelo usuário. As folhas seguem a grade de 12 × 12 quadros do elenco, com vistas de frente e de costas. Gabe usa a camisa branca com detalhes em laranja e preto dos líberos.

No modo Carreira, o Rino enfrenta Humanas, Phanters, Águias e Unissuam em partidas de um set, com dificuldade crescente. Cada vitória libera a etapa seguinte. O navegador salva o progresso para continuar mais tarde.

Os sprites individuais dos atletas e do técnico foram fornecidos pelo usuário em Sprites_Volei.zip; o sprite alternativo dos adversários foi extraído de Sprites_Voleibol.pdf, fornecido pelo usuário; o PDF não informa autoria ou licença dos desenhos. As variações de uniforme foram produzidas a partir desses quadros. O escudo da Atlética de Finanças UFRRJ usado nas bandeiras também foi fornecido pelo usuário. Geometria e efeitos sonoros são gerados pelo código deste projeto. O script scripts/extract_pdf_sprites.py reproduz a extração com pypdf e Pillow. Three.js e Vite são dependências de código aberto; suas licenças acompanham os respectivos pacotes em `node_modules`. As fontes Barlow Condensed e DM Sans são carregadas do Google Fonts e disponibilizadas sob a SIL Open Font License. A aplicação precisa de acesso à rede para carregar essas fontes, mas usa fontes de reserva caso não estejam disponíveis.

Os arquivos sem nomes foram associados provisoriamente: `Variante_10` a Ryan, `Variante_11` a GN, `Variante_2` a Fabio e `Variante_levantador` a Bahia. `Variante_3` permanece sem associação.
