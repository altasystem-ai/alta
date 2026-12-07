# The auto-login password file of macOS (/etc/kcpassword) for a test VM's account: the password XORed with Apple's
# fixed key, padded to a multiple of 12. Usage: python3 -I kcpassword.py <password> > kcpassword
import sys
key = [0x7D, 0x89, 0x52, 0x23, 0xD2, 0xBC, 0xDD, 0xEA, 0xA3, 0xB9, 0x1F]
p = list(sys.argv[1].encode()) + [0]
while len(p) % 12: p.append(0)
sys.stdout.buffer.write(bytes(b ^ key[i % len(key)] for i, b in enumerate(p)))
