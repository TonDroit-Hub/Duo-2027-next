def open_secondary(page,name):
    page.get_by_role('navigation',name='Navigation principale').get_by_role('button',name='Plus',exact=True).click()
    page.get_by_role('main').get_by_role('button',name=name,exact=True).click()
