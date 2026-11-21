import {gearCapacityReport} from './lib/dense-gear-capacity.mjs';
const report=gearCapacityReport();
console.log('| Bag | Format 35 bytes | Format 36 bytes |');
console.log('| ---: | ---: | ---: |');
for(const row of report.rows)console.log(`| ${row.count} | ${row.current} | ${row.next} |`);
console.log(`Max with ${report.headroom} bytes of headroom: ${report.maxWithHeadroom} items (${report.maxBytes} bytes).`);
console.log(`Per stored item after the roster is equipped: ${report.perStoredItem.current} -> ${report.perStoredItem.next} bytes.`);
console.log(`Per newly equipped item, including its equip slot: ${report.perEquippedItem.current} -> ${report.perEquippedItem.next} bytes.`);
