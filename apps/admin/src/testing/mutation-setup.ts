import '@angular/compiler'
import { getTestBed } from '@angular/core/testing'
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing'

/** What `ng test` does on its own; plain Vitest in mutation runs has to ask for it. */
getTestBed().initTestEnvironment(BrowserTestingModule, platformBrowserTesting())
