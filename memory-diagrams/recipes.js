/* Maqaami Library · memory-diagram recipes, one per structure (key = structure id). Massing style.
   Every volume is a box on a grid of cubes: [x, y, z, width, depth, height]. x runs along, y toward you, z up.
   A step either adds boxes ({add, from}) or cuts them away ({cut, to}); the piece floats in from / lifts out to
   up (default), down, +x, -x, +y (toward you), -y. split:true outlines every box on its own (stones, timbers);
   merge:true joins a step to the one before with no seam.
   Helpers: rep(n, i => box or [boxes]), ring(x,y,z,w,d,h,t), frame(x,y,z,w,h,d,t) (upright), bond(x,y,z,w,d,h,len).
   Edit in diagram-studio.html; download the file from there to replace this one. */
(function () {
const R = window.MemDiag.RECIPES;

/* =============================== ROOF =============================== */
R["flat-earth-roof"] = `{steps:[
 {t:"Stone walls", add:[[0,0,0,2,10,6],[10,0,0,2,10,6],[2,0,0,8,2,6]]},
 {t:"Main beams across the walls", add: rep(3,i=>[-1,2+i*3,6,14,1,1]), split:true},
 {t:"Joists and brushwood", add:[[0,0,7,12,10,1]]},
 {t:"Thick packed mud", add:[[0,0,8,12,10,2]]}
]}`;

R["ha-lantern-roof"] = `{steps:[
 {t:"Four posts around the ha", add:[[3,3,0,1,1,7],[8,3,0,1,1,7],[3,8,0,1,1,7],[8,8,0,1,1,7]]},
 {t:"Beams on the posts", add: ring(2,2,7,8,8,1)},
 {t:"A narrower layer of beams", add: ring(3,3,8,6,6,1)},
 {t:"The last layer leaves the smoke opening", add: ring(4,4,9,4,4,1)},
 {t:"Mud roof around the lantern", add: ring(0,0,7,12,12,1,2)}
]}`;

R["pyramidal-lantern-roof"] = `{steps:[
 {t:"Walls of the hall", add:[[0,0,0,11,11,5]]},
 {t:"Pyramidal roof", add:[[-1,-1,5,13,13,1],[0,0,6,11,11,1],[1,1,7,9,9,1],[2,2,8,7,7,1]]},
 {t:"Lantern", add:[[3,3,9,5,5,2]]},
 {t:"Open on all sides", cut:[[3,4,9,5,3,2],[4,3,9,3,5,2]], to:"+y"},
 {t:"Small roof and spire", add:[[2,2,11,7,7,1],[3,3,12,5,5,1],[4,4,13,3,3,1],[5,5,14,1,1,3]]}
]}`;

R["pitched-plank-roof"] = `{steps:[
 {t:"Stone walls", add:[[0,0,0,12,10,5]]},
 {t:"Gable ends built up", add:[[0,1,5,1,8,1],[0,3,6,1,4,1],[11,1,5,1,8,1],[11,3,6,1,4,1]]},
 {t:"Ridge beam", add:[[-1,4,7,14,2,1]]},
 {t:"Planks laid down both slopes", add:[[-1,-1,5,14,2,1],[-1,9,5,14,2,1],[-1,1,6,14,2,1],[-1,7,6,14,2,1],[-1,3,7,14,1,1],[-1,6,7,14,1,1],[-1,4,8,14,2,1]]}
]}`;

R["cgi-truss-roof"] = `{steps:[
 {t:"Block walls with a ring beam", add:[[0,0,0,12,1,6],[0,9,0,12,1,6]]},
 {t:"Light trusses", add: rep(4,i=>[[1+i*3,0,6,1,10,1],[1+i*3,4,7,1,2,2]]), split:true},
 {t:"Purlins", add:[[-1,1,7,14,1,1],[-1,8,7,14,1,1]], split:true},
 {t:"Corrugated iron sheets", add:[[-1,-1,8,14,4,1],[-1,7,8,14,4,1],[-1,3,9,14,4,1]]}
]}`;

R["rcc-slab-roof"] = `{steps:[
 {t:"Walls", add:[[0,0,0,12,1,5],[0,1,0,1,10,5],[11,1,0,1,10,5]]},
 {t:"Ring beam", add:[[0,0,5,12,1,1],[0,1,5,1,10,1],[11,1,5,1,10,1]]},
 {t:"Slab poured over steel bars", add:[[0,0,6,12,11,1]]}
]}`;

/* ============================== CEILING ============================== */
/* Gandeleksi, Gasiraski, Uzwariski, Uzwariski modified and Takhta: only the names are recorded, so no diagram */
R["pangtani-ceiling"] = `{steps:[
 {t:"Five columns", add:[[2,2,0,1,1,6],[10,2,0,1,1,6],[6,6,0,1,1,6],[2,10,0,1,1,6],[10,10,0,1,1,6]]},
 {t:"Beams on the columns", add:[[1,2,6,11,1,1],[1,6,6,11,1,1],[1,10,6,11,1,1]], split:true},
 {t:"Boards across the beams", add:[[0,0,7,13,13,1]]},
 {t:"Mud above", add:[[0,0,8,13,13,1]]}
]}`;

R["khatamband-ceiling"] = `{steps:[
 {t:"Backing boards, laid face up to work on", add:[[0,0,0,12,12,1]]},
 {t:"Frame of battens", add: ring(0,0,1,12,12,1)},
 {t:"Strips make the grid", add:[[4,1,1,1,10,1],[7,1,1,1,10,1],[1,4,1,3,1,1],[5,4,1,2,1,1],[8,4,1,3,1,1],[1,7,1,3,1,1],[5,7,1,2,1,1],[8,7,1,3,1,1]]},
 {t:"Small pieces fitted in a pattern", add:[[2,2,1,1,1,1],[5,2,1,1,1,1],[9,2,1,1,1,1],[2,5,1,1,1,1],[5,5,1,1,1,1],[9,5,1,1,1,1],[2,9,1,1,1,1],[5,9,1,1,1,1],[9,9,1,1,1,1]], split:true}
]}`;

/* =============================== WALL =============================== */
R["cator-cribbage-wall"] = `{steps:[
 {t:"Stone footing", add:[[-1,-1,0,17,5,1]]},
 {t:"Stone courses in mud", add:[[0,0,1,12,3,3]]},
 {t:"Cators on both faces, tied across", add:[[0,0,4,12,1,1],[0,2,4,12,1,1],[1,1,4,1,1,1],[5,1,4,1,1,1],[10,1,4,1,1,1]]},
 {t:"More courses, then the next cator", add:[[0,1,4,12,1,1],[0,0,5,12,3,3],[0,0,8,12,1,1],[0,2,8,12,1,1],[1,1,8,1,1,1],[5,1,8,1,1,1],[10,1,8,1,1,1]]},
 {t:"Cribbage at the corner: timbers crossed in pairs", from:"+x", split:true,
  add: rep(9,k=> k%2 ? [[12,0,1+k,3,1,1],[12,2,1+k,3,1,1]] : [[12,0,1+k,1,3,1],[14,0,1+k,1,3,1]])}
]}`;

R["bhatar-wall"] = `{steps:[
 {t:"Footing", add:[[-1,-1,0,14,5,1]]},
 {t:"Rubble courses", add:[[0,0,1,12,3,3]]},
 {t:"Bhatar: two runners joined by cross pieces", add:[[0,0,4,12,1,1],[0,2,4,12,1,1],[2,1,4,1,1,1],[6,1,4,1,1,1],[9,1,4,1,1,1]]},
 {t:"Rubble, then the next bhatar", add:[[0,1,4,12,1,1],[0,0,5,12,3,3],[0,0,8,12,1,1],[0,2,8,12,1,1],[2,1,8,1,1,1],[6,1,8,1,1,1],[9,1,8,1,1,1]]},
 {t:"Repeat to the roof", add:[[0,1,8,12,1,1],[0,0,9,12,3,2]]}
]}`;

R["rubble-mud-wall"] = `{steps:[
 {t:"Footing of large stones", add: rep(4,i=>[-1+i*4,-1,0,4,5,1]), split:true},
 {t:"Rubble courses in mud mortar", add:[[0,0,1,14,3,4]]},
 {t:"Through-stones across the wall", add:[[2,-1,5,1,5,1],[6,-1,5,1,5,1],[10,-1,5,1,5,1]], split:true},
 {t:"Upper courses", add:[[0,0,5,14,3,4]]}
]}`;

R["dressed-stone-wall"] = `{steps:[
 {t:"Levelled bed", add:[[-1,-1,0,16,5,1]]},
 {t:"Dressed blocks, joints staggered", add: bond(0,0,1,12,3,4,3), split:true},
 {t:"Long corner stones, alternating", from:"+x", add: rep(8,k=> k%2 ? [12,0,1+k,2,3,1] : [12,-1,1+k,2,4,1]), split:true},
 {t:"Upper courses", add: bond(0,0,5,12,3,4,3), split:true}
]}`;

R["banded-stone-wall"] = `{steps:[
 {t:"Plinth band", add:[[0,0,0,12,3,1]]},
 {t:"Rubble up to the sill", add:[[0,0,1,12,3,3]]},
 {t:"Sill band", add:[[0,0,4,12,3,1]]},
 {t:"Wall beside the window opening", add:[[0,0,5,4,3,3],[8,0,5,4,3,3]]},
 {t:"Lintel band", add:[[0,0,8,12,3,1]]},
 {t:"Wall, then roof band", add:[[0,0,9,12,3,2],[0,0,11,12,3,1]], split:true}
]}`;

R["dhajji-wall"] = `{steps:[
 {t:"Stone plinth", add:[[-1,0,0,15,3,1]]},
 {t:"Timber frame: sill, posts, rails", add:[[0,0,1,13,3,1],[0,0,2,1,3,7],[4,0,2,1,3,7],[8,0,2,1,3,7],[12,0,2,1,3,7],[1,0,5,3,3,1],[5,0,5,3,3,1],[9,0,5,3,3,1],[0,0,9,13,3,1]]},
 {t:"Small stones and mud fill each panel", from:"+y", split:true,
  add: rep(3,i=>[[1+i*4,0,2,3,2,3],[1+i*4,0,6,3,2,3]])}
]}`;

R["confined-masonry-wall"] = `{steps:[
 {t:"Plinth beam", add:[[0,0,0,13,3,1]]},
 {t:"Brick panels, gaps left for columns", add:[[1,0,1,5,3,6],[7,0,1,5,3,6]], split:true},
 {t:"Tie columns poured between", add:[[0,0,1,1,3,6],[6,0,1,1,3,6],[12,0,1,1,3,6]]},
 {t:"Tie beam on top", add:[[0,0,7,13,3,1]]}
]}`;

R["block-masonry-wall"] = `{steps:[
 {t:"Concrete footing", add:[[-1,-1,0,14,4,1]]},
 {t:"Blocks, joints staggered", add: bond(0,0,1,12,2,4,2), split:true},
 {t:"Lintel band", add:[[0,0,5,12,2,1]]},
 {t:"Upper blocks and roof band", add: bond(0,0,6,12,2,3,2).concat([[0,0,9,12,2,1]]), split:true}
]}`;

R["earth-block-wall"] = `{steps:[
 {t:"Stone plinth to keep water out", add:[[0,0,0,12,3,2]]},
 {t:"Earth blocks laid in mud", add: bond(0,0,2,12,3,4,3), split:true},
 {t:"Or earth rammed in layers", add:[[0,0,6,12,3,1],[0,0,7,12,3,1]], split:true},
 {t:"Timber wall plate", add:[[-1,0,8,14,3,1]]}
]}`;

R["plank-wall"] = `{steps:[
 {t:"Stone base", add:[[-1,0,0,14,3,1]]},
 {t:"Sill and slotted posts", add:[[0,0,1,12,3,1],[0,0,2,1,3,6],[11,0,2,1,3,6]]},
 {t:"Planks slid into the slots", add: rep(6,i=>[1,1,2+i,10,1,1]), split:true},
 {t:"Top plate", add:[[0,0,8,12,3,1]]}
]}`;

R["retaining-wall"] = `{steps:[
 {t:"Lower terrace", add:[[0,0,0,12,12,1]]},
 {t:"Footing at the foot of the slope", add:[[0,6,1,12,3,1]]},
 {t:"Dry stone courses, each set back", add: rep(5,k=>[0,6-Math.floor((k+1)/2),2+k,12,2,1]), split:true},
 {t:"Earth filled behind", from:"-y", add: rep(6,k=>[0,0,1+k,12,6-Math.floor(k/2),1])},
 {t:"Upper terrace field", add:[[0,0,7,12,4,1]]}
]}`;

/* ============================ FOUNDATION ============================ */
R["dry-stone-footing"] = `{steps:[
 {t:"Ground", add:[[0,0,0,12,10,4]]},
 {t:"Trench dug to firm ground (front cut away)", cut:[[0,3,1,12,7,3]]},
 {t:"Large flat stones at the bottom", add: rep(4,i=>[i*3,3,1,3,4,1]), split:true},
 {t:"Courses step in", add:[[0,3,2,12,4,1],[0,4,3,12,2,1]], split:true},
 {t:"Wall rises above the ground", add:[[0,4,4,12,2,5]]}
]}`;

R["mother-stone"] = `{steps:[
 {t:"A large boulder left in place", add:[[0,0,0,5,5,2],[1,0,2,4,4,1],[1,1,3,2,3,1]]},
 {t:"Footing levelled against it", add:[[5,0,0,7,5,2]]},
 {t:"Wall built on and around the stone", add:[[1,1,3,11,3,5],[5,1,2,7,3,1],[3,1,2,2,3,1]]},
 {t:"Roof", add:[[0,0,8,12,5,1]]}
]}`;

R["raised-plinth"] = `{steps:[
 {t:"Ground", add:[[-1,-1,0,14,14,1]]},
 {t:"Stone plinth built up", add:[[0,0,1,12,12,2]]},
 {t:"Walls set back from the edge", add: ring(1,1,3,10,10,5)}
]}`;

R["banded-strip-foundation"] = `{steps:[
 {t:"Ground", add:[[0,0,0,12,10,4]]},
 {t:"Trench (front cut away)", cut:[[0,3,1,12,7,3]]},
 {t:"Lean concrete strip", add:[[0,3,1,12,4,1]]},
 {t:"Stone masonry footing", add:[[0,3,2,12,4,1],[0,4,3,12,2,1]], split:true},
 {t:"Concrete plinth band", add:[[0,4,4,12,2,1]]},
 {t:"Wall above", add:[[0,4,5,12,2,4]]}
]}`;

R["retaining-basement"] = `{steps:[
 {t:"Sloping ground", add:[[0,0,0,12,12,1],[0,0,1,12,8,4]]},
 {t:"Cut into the slope", cut:[[0,4,1,12,4,4]], to:"+y"},
 {t:"Retaining wall against the cut", add:[[0,4,1,12,1,4]]},
 {t:"Lower storey walls", add:[[0,5,1,1,7,4],[11,5,1,1,7,4],[1,11,1,10,1,4]]},
 {t:"Floor level with the upper ground", add:[[0,4,5,12,8,1]]},
 {t:"House above", add: ring(0,4,6,12,8,4)}
]}`;

/* ============================== WINDOW ============================== */
R["small-lintel-window"] = `{steps:[
 {t:"Wall up to the sill", add:[[0,0,0,12,3,4]]},
 {t:"Jambs either side", add:[[0,0,4,5,3,3],[7,0,4,5,3,3]]},
 {t:"Timber lintel, longer than the opening", add:[[4,0,7,4,3,1]]},
 {t:"Wall continues above", add:[[0,0,7,4,3,3],[8,0,7,4,3,3],[4,0,8,4,3,2]]},
 {t:"Small frame and shutter", from:"+y", add:[[5,1,4,2,1,3]]}
]}`;

R["panjira-window"] = `{steps:[
 {t:"Wall with an opening", add:[[0,0,0,12,3,3],[0,0,3,3,3,6],[9,0,3,3,3,6],[0,0,9,12,3,2]]},
 {t:"Timber frame", from:"+y", add: frame(3,2,3,6,6)},
 {t:"Lattice: the panjira", from:"+y", split:true, add:[[4,2,4,1,1,1],[6,2,4,1,1,1],[5,2,5,1,1,1],[7,2,5,1,1,1],[4,2,6,1,1,1],[6,2,6,1,1,1],[5,2,7,1,1,1],[7,2,7,1,1,1]]}
]}`;

R["bay-window"] = `{steps:[
 {t:"Wall with a wide opening", add:[[0,0,0,12,2,4],[0,0,4,3,2,6],[9,0,4,3,2,6],[0,0,10,12,2,1]]},
 {t:"Beams cantilevered out", from:"-y", add:[[4,2,3,1,3,1],[7,2,3,1,3,1]], split:true},
 {t:"Bay floor", add:[[3,2,4,6,3,1]]},
 {t:"Enclosed bay", add:[[3,2,5,6,3,4]]},
 {t:"Windows on three sides", cut:[[4,4,6,4,1,2]], to:"+y"},
 {t:"Small roof", add:[[2,2,9,8,4,1]]}
]}`;

R["glazed-window"] = `{steps:[
 {t:"Wall up to the sill", add:[[0,0,0,12,2,3]]},
 {t:"Sill and jambs", add:[[3,0,3,6,3,1],[0,0,3,3,2,6],[9,0,3,3,2,6]]},
 {t:"Frame set in the opening", from:"+y", add: frame(3,1,4,6,5).concat([[5,1,5,1,1,3]])},
 {t:"Lintel band and wall above", add:[[0,0,9,12,2,1],[0,0,10,12,2,2]], split:true}
]}`;

R["banded-window"] = `{steps:[
 {t:"Wall up to the sill", add:[[0,0,0,12,3,4]]},
 {t:"Sill band", add:[[0,0,4,12,3,1]]},
 {t:"Reinforced verticals beside the opening", add:[[3,0,5,1,3,4],[8,0,5,1,3,4]]},
 {t:"Wall between", add:[[0,0,5,3,3,4],[9,0,5,3,3,4]]},
 {t:"Lintel band", add:[[0,0,9,12,3,1]]},
 {t:"Window frame", from:"+y", add: frame(4,1,5,4,4)}
]}`;

/* =============================== DOOR =============================== */
R["carved-door"] = `{steps:[
 {t:"Wall with the door opening", add:[[0,0,0,3,3,11],[9,0,0,3,3,11],[3,0,9,6,3,2]]},
 {t:"Stone threshold", from:"+y", add:[[3,0,0,6,4,1]]},
 {t:"Outer frame: heavy posts and lintel", from:"+y", add: frame(3,2,1,6,8)},
 {t:"Inner frame, stepped in, carved", from:"+y", add: frame(4,1,1,4,7)},
 {t:"Two door leaves", from:"+y", add:[[5,0,1,1,1,6],[6,0,1,1,1,6]], split:true}
]}`;

R["baloski-hing"] = `{steps:[
 {t:"Opening and threshold", add:[[0,0,0,4,3,10],[8,0,0,4,3,10],[4,0,8,4,3,2],[4,0,0,4,4,1]]},
 {t:"Leaf on a pivot post, no metal hinge", from:"+y", add:[[4,1,1,1,1,7],[5,1,1,3,1,7]], split:true},
 {t:"Finger recesses instead of a handle", cut:[[7,1,4,1,1,1]], to:"+y"}
]}`;

R["mosaic-door"] = `{steps:[
 {t:"Opening and frame", add:[[0,0,0,4,3,10],[8,0,0,4,3,10],[4,0,8,4,3,2],[4,2,1,1,1,7],[7,2,1,1,1,7]]},
 {t:"Panelled leaves", from:"+y", add:[[5,1,1,1,1,7],[6,1,1,1,1,7]], split:true},
 {t:"Panels cut for the glass", cut:[[5,1,2,2,1,1],[5,1,4,2,1,1],[5,1,6,2,1,1]], to:"+y"},
 {t:"Coloured glass set in", from:"+y", add:[[5,1,2,2,1,1],[5,1,4,2,1,1],[5,1,6,2,1,1]], split:true}
]}`;

R["sunken-entrance"] = `{steps:[
 {t:"The lane", add:[[0,0,0,12,12,4]]},
 {t:"House wall along the lane", add:[[0,3,4,12,3,7]]},
 {t:"Door set about a metre above the lane", cut:[[5,3,5,2,3,4]], to:"+y"},
 {t:"Vestibule dug below the lane, inside", cut:[[4,0,3,4,3,1]]},
 {t:"Step up to the door", from:"+y", add:[[5,6,4,2,1,1]]}
]}`;

R["banded-door"] = `{steps:[
 {t:"Plinth band", add:[[0,0,0,12,3,1]]},
 {t:"Reinforced verticals at both sides", add:[[3,0,1,1,3,8],[8,0,1,1,3,8]]},
 {t:"Wall between the bands", add:[[0,0,1,3,3,8],[9,0,1,3,3,8]]},
 {t:"Lintel band ties it together", add:[[0,0,9,12,3,1]]},
 {t:"Door frame and leaf", from:"+y", add:[[4,1,1,4,1,8]]}
]}`;

/* ============================== BALCONY ============================== */
R["jharoq"] = `{steps:[
 {t:"Upper wall of the house", add:[[0,0,0,12,2,4],[0,0,4,3,2,6],[9,0,4,3,2,6],[0,0,10,12,2,1]]},
 {t:"Brackets cantilevered out", from:"-y", add:[[4,2,3,1,3,1],[7,2,3,1,3,1]], split:true},
 {t:"Half-octagonal floor", add:[[3,2,4,6,2,1],[4,4,4,4,1,1]]},
 {t:"Posts and screens around it", add:[[3,2,5,1,2,4],[8,2,5,1,2,4],[4,4,5,4,1,4]]},
 {t:"Jali openings", cut:[[5,4,6,2,1,2]], to:"+y"},
 {t:"Roof over the bay", add:[[2,2,9,8,3,1],[3,5,9,6,1,1]]}
]}`;

R["jaroka"] = `{steps:[
 {t:"Stone base", add:[[0,0,0,12,8,1]]},
 {t:"Ground floor posts and beam", add:[[0,7,1,1,1,3],[4,7,1,1,1,3],[7,7,1,1,1,3],[11,7,1,1,1,3],[0,7,4,12,1,1]]},
 {t:"Floor and second storey", add:[[0,0,5,12,8,1],[0,7,6,1,1,3],[4,7,6,1,1,3],[7,7,6,1,1,3],[11,7,6,1,1,3],[0,7,9,12,1,1]]},
 {t:"Third storey", add:[[0,0,10,12,8,1],[0,7,11,1,1,3],[4,7,11,1,1,3],[7,7,11,1,1,3],[11,7,11,1,1,3],[0,7,14,12,1,1]]},
 {t:"Roof", add:[[-1,-1,15,14,10,1]]}
]}`;

R["angun"] = `{steps:[
 {t:"Floor of the upper storey", add:[[0,0,0,12,8,1]]},
 {t:"Back and side walls", add:[[0,0,1,12,2,6],[0,2,1,2,6,6],[10,2,1,2,6,6]]},
 {t:"Open front: posts on a low parapet", add:[[2,7,1,8,1,1],[4,7,2,1,1,5],[7,7,2,1,1,5]]},
 {t:"Beam and roof", add:[[2,7,7,8,1,1],[-1,-1,8,14,10,1]], split:true}
]}`;

R["baldi"] = `{steps:[
 {t:"Low stone platform beside the path", add:[[0,0,0,12,6,1]]},
 {t:"Timber posts", add: rep(4,i=>[[i*3+1,0,1,1,1,5],[i*3+1,5,1,1,1,5]]), split:true},
 {t:"Beams on the posts", add:[[0,0,6,12,1,1],[0,5,6,12,1,1]], split:true},
 {t:"Joists and mud roof", add:[[-1,-1,7,14,8,1]]}
]}`;

R["baramdah"] = `{steps:[
 {t:"Front wall of the house", add:[[0,0,0,12,2,8]]},
 {t:"Raised floor in front", add:[[0,2,0,12,6,1]]},
 {t:"Row of posts", add: rep(4,i=>[i*3+1,7,1,1,1,6]), split:true},
 {t:"Beam along the posts", add:[[0,7,7,12,1,1]]},
 {t:"Roof from wall to beam", add:[[0,0,8,12,8,1]]}
]}`;

R["cantilever-veranda"] = `{steps:[
 {t:"Upper wall", add:[[0,0,0,12,2,10]]},
 {t:"Joists built into the wall, sticking out", from:"-y", add: rep(4,i=>[1+i*3,2,4,1,4,1]), split:true},
 {t:"Floor boards", add:[[0,2,5,12,4,1]]},
 {t:"Railing posts", add: rep(4,i=>[1+i*3,5,6,1,1,2]), split:true},
 {t:"Top rail", add:[[0,5,8,12,1,1]]}
]}`;

R["leepa-veranda"] = `{steps:[
 {t:"Stone pads", add: rep(4,i=>[[i*4,0,0,1,1,1],[i*4,6,0,1,1,1]]), split:true},
 {t:"Timber posts", add: rep(4,i=>[[i*4,0,1,1,1,6],[i*4,6,1,1,1,6]]), split:true},
 {t:"Beams", add:[[0,0,7,13,1,1],[0,6,7,13,1,1]], split:true},
 {t:"Gable roof", add:[[-1,-1,8,15,9,1],[-1,1,9,15,5,1],[-1,3,10,15,1,1]]}
]}`;

/* ============================== COLUMN ============================== */
R["ha-posts"] = `{steps:[
 {t:"Floor of the ha", add:[[0,0,0,12,12,1]]},
 {t:"Four posts on stone bases", add:[[3,3,1,1,1,7],[8,3,1,1,1,7],[3,8,1,1,1,7],[8,8,1,1,1,7]]},
 {t:"Beams across the tops", add: ring(2,2,8,8,8,1)},
 {t:"Lantern beams, each layer narrower", add: ring(3,3,9,6,6,1).concat(ring(4,4,10,4,4,1)), split:true}
]}`;

R["shiri-dako"] = `{steps:[
 {t:"Base stone set in the floor", add:[[0,0,0,4,4,1]]},
 {t:"Timber shaft", add:[[1,1,1,2,2,8]]},
 {t:"Carved block at the top", add:[[0,0,9,4,4,1]]},
 {t:"Bracket spreading to the beam", add:[[-3,1,10,10,2,1]]},
 {t:"Beam carried above", add:[[-5,1,11,14,2,1]]}
]}`;

R["voluted-capital"] = `{steps:[
 {t:"Base", add:[[0,0,0,4,4,1]]},
 {t:"Shaft", add:[[1,1,1,2,2,8]]},
 {t:"Capital block", add:[[0,0,9,4,4,1]]},
 {t:"Bracket with curled ends", add:[[-3,1,10,10,2,1],[-3,1,9,1,2,1],[6,1,9,1,2,1]]},
 {t:"Beam", add:[[-5,1,11,14,2,1]]}
]}`;

R["cribbage-column"] = `{steps:[
 {t:"Footing stone", add:[[-1,-1,0,6,6,1]]},
 {t:"Two timbers laid parallel", add:[[0,0,1,4,1,1],[0,3,1,4,1,1]], split:true},
 {t:"Two more across them, pegged", add:[[0,0,2,1,4,1],[3,0,2,1,4,1]], split:true},
 {t:"Repeat, alternating: an open box", split:true, add: rep(6,k=> k%2 ? [[0,0,3+k,1,4,1],[3,0,3+k,1,4,1]] : [[0,0,3+k,4,1,1],[0,3,3+k,4,1,1]])},
 {t:"Filled with stone", add:[[1,1,1,2,2,8]]}
]}`;

R["leepa-post-beam"] = `{steps:[
 {t:"Stone sill", add:[[0,0,0,13,3,1]]},
 {t:"Sole plate", add:[[0,1,1,13,1,1]]},
 {t:"Posts", add: rep(4,i=>[i*4,1,2,1,1,6]), split:true},
 {t:"Beam on top", add:[[0,1,8,13,1,1]]}
]}`;

R["rc-column"] = `{steps:[
 {t:"Concrete footing pad", add:[[0,0,0,6,6,1]]},
 {t:"Column cast around its steel cage", add:[[2,2,1,2,2,8]]},
 {t:"Beams cast into the top", add:[[-3,2,9,12,2,2],[2,-3,9,2,12,2]]}
]}`;

/* ============================== INTERIOR ============================== */
R["mun-platform"] = `{steps:[
 {t:"Floor of the room", add:[[0,0,0,12,10,1]]},
 {t:"Platforms built up about 20 cm", add:[[0,0,1,3,10,1],[9,0,1,3,10,1]], split:true},
 {t:"Timber edges", add:[[3,0,1,1,10,1],[8,0,1,1,10,1]], split:true},
 {t:"Hearth in the middle", add:[[5,4,1,2,2,1]]},
 {t:"Four posts of the ha", add:[[4,2,1,1,1,6],[7,2,1,1,1,6],[4,7,1,1,1,6],[7,7,1,1,1,6]], split:true}
]}`;

R["shahnashin"] = `{steps:[
 {t:"Back wall", add:[[0,0,0,12,2,9]]},
 {t:"Side walls of the niche", add:[[0,2,0,3,4,9],[9,2,0,3,4,9]]},
 {t:"Raised sleeping floor", add:[[3,2,0,6,4,2]]},
 {t:"Lintel over the front", add:[[3,2,6,6,4,1]]},
 {t:"Wall above", add:[[3,2,7,6,4,2]]}
]}`;

R["taqchi"] = `{steps:[
 {t:"Wall built up", add:[[0,0,0,12,3,9]]},
 {t:"Niches left in the wall", cut:[[2,1,4,2,2,3],[5,1,4,2,2,3],[8,1,4,2,2,3]], to:"+y"},
 {t:"A shelf in each niche", from:"+y", add:[[2,1,5,2,2,1],[5,1,5,2,2,1],[8,1,5,2,2,1]], split:true}
]}`;
})();
