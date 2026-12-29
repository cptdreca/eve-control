"""Regression check: Browser Helper's mandatory launch components must be packaged."""
import sys
import xml.etree.ElementTree as ET

path = sys.argv[1]
root = ET.parse(path).getroot()
a = '{http://schemas.android.com/apk/res/android}'
app = root.find('application')
assert app is not None, 'Missing application'
activities = {node.get(a+'name'): node for node in app.findall('activity')}
base = 'com.google.androidbrowserhelper.trusted.'
for name in ['LauncherActivity', 'ManageDataLauncherActivity', 'FocusActivity']:
    assert base+name in activities, f'Missing required Browser Helper component: {name}'
assert app.get(a+'manageSpaceActivity') == base+'ManageDataLauncherActivity'
manage = activities[base+'ManageDataLauncherActivity']
meta = {m.get(a+'name'): m.get(a+'value') for m in manage.findall('meta-data')}
assert meta['android.support.customtabs.trusted.MANAGE_SPACE_URL'] == 'https://app.eve-control.de/'
launcher = activities[base+'LauncherActivity']
assert launcher.get(a+'exported') == 'true'
assert root.get('package') == 'de.evecontrol.android'
print('Android launch components and site-settings configuration verified.')
