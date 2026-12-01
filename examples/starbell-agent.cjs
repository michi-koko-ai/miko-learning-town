const H = require('../dist/dome-harness');
const [sky = 'clear', fee = '1', sound = 'high', delivery = 'once'] = process.argv.slice(2);
if (!['once', 'repeat'].includes(delivery)) throw Error('Delivery must be once or repeat');
console.log(JSON.stringify(H.run(sky, fee, sound, delivery === 'repeat'), null, 2));
