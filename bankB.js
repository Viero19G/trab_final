const net = require("net");

let balance = 20; // Banco B começa com R$20

const server = net.createServer((socket) => {
  socket.on("data", (data) => {
    const msg = JSON.parse(data.toString());

    if (msg.type === "PREPARE") {
      console.log(`[Banco B] PREPARE recebido | Valor: R$${msg.amount}`);
      console.log("[Banco B] Votando: YES");
      socket.write(JSON.stringify({ vote: "YES" }));
    }

    if (msg.type === "COMMIT") {
      balance += msg.amount;
      console.log(`[Banco B] COMMIT. Crédito de R$${msg.amount}. Novo saldo: R$${balance}`);
      socket.write(JSON.stringify({ status: "OK" }));
    }

    if (msg.type === "ABORT") {
      console.log("[Banco B] ABORT. Nenhuma alteração feita.");
      socket.write(JSON.stringify({ status: "OK" }));
    }
  });
});

server.listen(5002, () => {
  console.log("[Banco B] Escutando na porta 5002 | Saldo inicial: R$20");
});
