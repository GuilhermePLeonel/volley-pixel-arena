# Desenvolvimento local

- Este checkout corresponde a `GuilhermePLeonel/volley-pixel-arena`; o remoto `origin` é o GitHub.
- Use Node.js 24 LTS e npm. Instale com `npm ci` quando as dependências ou o lockfile mudarem.
- Execute `npm run dev` para abrir o jogo em `http://127.0.0.1:5173`. O Vite atualiza o navegador ao salvar.
- Antes de concluir mudanças de código ou dependências, execute `npm run check` (testes e build).
- Não adicione `node_modules/`, `dist/`, logs ou credenciais ao Git.

# Sincronização e publicação

- Atualize com `npm run sync` (`git pull --ff-only`), preservando alterações locais e sem forçar históricos.
- Revise os arquivos e faça um commit antes de `npm run publicar`. Esse comando valida a branch `main`, o estado do checkout e a versão remota, executa os checks e faz o push sem força.
- Cada push na `main` aciona `.github/workflows/pages.yml`. Quando o usuário pedir publicação, acompanhe o run correspondente ao commit até concluir.
- Site público: `https://guilhermepleonel.github.io/volley-pixel-arena/`.
- O usuário definiu o GitHub Pages como único destino de publicação. Mantenha essa configuração nas próximas alterações.
- O Git usa o Git Credential Manager do Windows. Nunca exiba tokens nem os grave no repositório. A instalação da GitHub CLI, por si só, não implica login na CLI; verifique a autenticação antes de usá-la.
