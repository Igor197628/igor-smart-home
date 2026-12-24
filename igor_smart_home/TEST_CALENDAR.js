const assert=require('node:assert/strict');
const {options,calendar,effective}=require('./web/calendar.js');
const examples={
 '2026-12-24':'olentzero','2026-12-25':'christmas','2026-12-31':'newyear',
 '2027-01-01':'newyear','2027-01-05':'reyes','2027-01-06':'reyes',
 '2027-01-07':'winter','2027-02-14':'valentine','2027-02-04':'carnival',
 '2027-02-09':'carnival','2027-02-10':'winter','2027-03-21':'easter',
 '2027-03-28':'easter','2027-03-29':'spring','2027-05-01':'spring',
 '2027-06-22':'summer','2027-06-23':'sanjuan','2027-06-24':'sanjuan',
 '2027-08-15':'summer','2027-09-01':'autumn','2027-10-12':'hispanidad',
 '2027-10-25':'halloween','2027-10-31':'halloween','2027-11-01':'autumn'
};
for(const [date,id] of Object.entries(examples))assert.equal(calendar(new Date(date+'T12:00:00Z')),id,date);
assert.equal(calendar(new Date('2026-12-23T23:00:00Z')),'olentzero');
assert.equal(calendar(new Date('2026-12-23T22:59:59Z')),'christmas');
assert.equal(effective('summer',new Date('2026-12-24T12:00:00Z')),'summer');
assert.equal(effective('auto',new Date('2026-12-24T12:00:00Z')),'olentzero');
assert.equal(new Set(options.map(x=>x[0])).size,options.length);
console.log('Calendario: '+(Object.keys(examples).length+5)+' comprobaciones correctas.');
