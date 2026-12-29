import { provideHttpClient } from '@angular/common/http'
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { firstValueFrom } from 'rxjs'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { TranslocoHttpLoader } from './transloco-http.loader'

describe('TranslocoHttpLoader', () => {
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] })
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  it('loads the dictionary of the requested language from the public assets', async () => {
    const result = firstValueFrom(TestBed.inject(TranslocoHttpLoader).getTranslation('uk'))

    http.expectOne('/assets/i18n/uk.json').flush({ 'nav.users': 'Користувачі' })

    await expect(result).resolves.toEqual({ 'nav.users': 'Користувачі' })
  })
})
