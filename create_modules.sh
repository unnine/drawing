#!/bin/bash

# cellManager (994-1218)
sed -n '994,1218p' app.js | sed '1,2d' > /tmp/cellManager_content.txt

# drawingManager (1219-1318) 
sed -n '1219,1318p' app.js | sed '1,2d' > /tmp/drawingManager_content.txt

# eventHandlers (1319-1730)
sed -n '1319,1730p' app.js | sed '1,2d' > /tmp/eventHandlers_content.txt

# uiController (1731-1829)
sed -n '1731,1829p' app.js | sed '1,2d' > /tmp/uiController_content.txt

# contextMenuManager (1830-1967)
sed -n '1830,1967p' app.js | sed '1,2d' > /tmp/contextMenuManager_content.txt

# api (1968-2077)
sed -n '1968,2077p' app.js | sed '1,2d' > /tmp/api_content.txt

echo "모듈 내용 추출 완료"
