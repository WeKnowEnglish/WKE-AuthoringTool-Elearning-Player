// Exit only the dedicated loopback QA fixture started by this config.
export default async function teardown() {
  await fetch('http://127.0.0.1:4338/__shutdown',{method:'POST'}).catch(()=>undefined);
}
