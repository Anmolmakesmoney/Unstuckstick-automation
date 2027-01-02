# four.sh W a,b,.. : contact sheet with 4 browsers
rm -f out/still_*; IFS=, read -ra T <<<"$2"; for k in 0 1 2 3; do L=$(for ((i=k;i<${#T[@]};i+=4)); do printf "%s," "${T[i]}"; done); [ -n "$L" ] && timeout 100 node render.cjs still "${L%,}" $1 & done; wait
F=(); for x in "${T[@]}"; do F+=(out/still_$x.jpg); done; python3 - "$3" "${F[@]}" <<'P'
import sys; from PIL import Image
I=[Image.open(f) for f in sys.argv[2:]]; w=330; h=int(w*16/9); c=min(6,len(I)); r=-(-len(I)//c); S=Image.new('RGB',(c*w,r*h))
for i,m in enumerate(I): S.paste(m.resize((w-4,h-4)),(i%c*w,i//c*h))
S.save(sys.argv[1],quality=88)
P
