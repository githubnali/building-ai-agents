export async function getInventory(itemId) {

    console.log("Fetching stock details for menu...");

    const resp = await fetch("http://127.0.0.1:3001/inventory.json");
    const stock = await resp.json();
    return stock[itemId];
}