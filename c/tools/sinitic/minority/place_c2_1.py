# plate C2-1: the automatic search bent the south of the plate, so it is placed from town positions
import sys; sys.path.insert(0,'.')
import plate, pickle
cp=[((126.53,45.80),(1306,1791)),((123.92,47.35),(970,1562)),((125.32,43.82),(1174,2166)),((122.26,43.61),(799,2282)),((122.84,45.62),(799,1925)),((127.50,50.25),(1098,955)),((128.90,47.73),(1501,1373)),((126.55,43.84),(1409,2129)),((119.77,49.21),(342,1287)),((125.10,46.59),(1025,1663))]
P=plate.Plate('C2-1.png',4800000); P.place(exclude=[(1900,2440,2300,3270)],cps=cp)
pickle.dump((P.co,P.ico,P.c0,P.sc),open('C2-1.fit','wb'))
