const net = require("net");

let balance = 100; // Banco A começa com R$100

const server = net.createServer((socket) => {
  socket.on("data", (data) => {
    const msg = JSON.parse(data.toString());

    if (msg.type === "PREPARE") {
      console.log(`[Banco A] PREPARE recebido | Valor: R$${msg.amount} | Saldo atual: R$${balance}`);
      const vote = balance >= msg.amount ? "YES" : "NO";
      console.log(`[Banco A] Votando: ${vote}`);
      socket.write(JSON.stringify({ vote }));
    }

    if (msg.type === "COMMIT") {
      balance -= msg.amount;
      console.log(`[Banco A] COMMIT. Débito de R$${msg.amount}. Novo saldo: R$${balance}`);
      socket.write(JSON.stringify({ status: "OK" }));
    }

    if (msg.type === "ABORT") {
      console.log("[Banco A] ABORT. Nenhuma alteração feita.");
      socket.write(JSON.stringify({ status: "OK" }));
    }
  });
});

server.listen(5001, () => {
  console.log("[Banco A] Escutando na porta 5001 | Saldo inicial: R$100");
});
