let example = {round:1,eligible:[1,2,3],status:'TUTUP',total:45,leaders:[1,2],votes:20};
let counts = [0,0,0];
simulate = command=>{
  if (command==='lanjut') {
    counts = [0,0,0];
    example = {round:example.round+1,eligible:example.leaders,status:'BUKA',total:0};
  } else if (command.startsWith('contoh')) {
    counts[Number(command.slice(-1))-1]++;
    example.total++;
  } else if (command==='tutup') {
    example.status = 'TUTUP';
    example.votes = Math.max(...counts);
    example.leaders = example.total ? example.eligible.filter(n=>counts[n-1]===example.votes) : [];
  } else if (command==='buka') example.status='BUKA';
  return {...example};
};
